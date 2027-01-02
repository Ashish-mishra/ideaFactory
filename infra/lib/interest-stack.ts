import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subs from "aws-cdk-lib/aws-sns-subscriptions";
import * as apigw from "aws-cdk-lib/aws-apigatewayv2";
import * as integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as authorizers from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as path from "node:path";

/** Collects "notify me" WhatsApp numbers for gift concepts and alerts the owner via WhatsApp Cloud API. */
export class InterestStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const table = new dynamodb.Table(this, "InterestTable", {
      tableName: "ideafactory-interest",
      partitionKey: { name: "pk", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "sk", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttl",
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      pointInTimeRecovery: true,
    });

    // Email alerts. The address comes from the ALERT_EMAIL env var at deploy time, not from the repo.
    const topic = new sns.Topic(this, "InterestAlerts", { displayName: "uniqueideas.in interest alerts" });
    if (process.env.ALERT_EMAIL) topic.addSubscription(new subs.EmailSubscription(process.env.ALERT_EMAIL));

    const ssmPrefix = "/gift-shop/prod";
    const fn = new nodejs.NodejsFunction(this, "InterestFn", {
      entry: path.join(__dirname, "..", "lambda", "interest", "index.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      architecture: lambda.Architecture.ARM_64,
      environment: {
        INTEREST_TABLE: table.tableName,
        ALERT_TOPIC_ARN: topic.topicArn,
        WHATSAPP_SSM_PREFIX: ssmPrefix,
        WHATSAPP_TEMPLATE: "new_gift_interest",
        ALLOWED_ORIGINS: "https://uniqueideas.in,http://localhost:3100",
        IP_SALT: process.env.IP_SALT ?? "idf-default-salt-change-me",
      },
      bundling: { minify: true, sourceMap: false, externalModules: ["@aws-sdk/*"] },
    });
    table.grantReadWriteData(fn);

    // Anonymous demand counts, shop applications and the owner's insights report.
    // Create the access key once: aws ssm put-parameter --type SecureString --name /ideafactory/insights-token --value <long random string>
    const tokenParam = "/ideafactory/insights-token";
    const demandFn = new nodejs.NodejsFunction(this, "DemandFn", {
      entry: path.join(__dirname, "..", "lambda", "interest", "demand.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 256,
      timeout: cdk.Duration.seconds(15),
      architecture: lambda.Architecture.ARM_64,
      environment: {
        INTEREST_TABLE: table.tableName,
        ALERT_TOPIC_ARN: topic.topicArn,
        INSIGHTS_TOKEN_PARAM: tokenParam,
        ALLOWED_ORIGINS: "https://uniqueideas.in,http://localhost:3100",
        IP_SALT: process.env.IP_SALT ?? "idf-default-salt-change-me",
      },
      bundling: { minify: true, sourceMap: false, externalModules: ["@aws-sdk/*"] },
    });
    table.grantReadWriteData(demandFn);
    topic.grantPublish(demandFn);
    demandFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter${tokenParam}`],
      })
    );

    // Shop accounts. People join only by invitation, sent when the owner approves an application.
    // Cognito's built-in sender allows about 50 emails a day; connect SES here if that is ever too few.
    const shopPool = new cognito.UserPool(this, "ShopUsers", {
      userPoolName: "ideafactory-shops",
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      passwordPolicy: {
        minLength: 10, requireDigits: true, requireLowercase: true, requireUppercase: false, requireSymbols: false,
        tempPasswordValidity: cdk.Duration.days(7),
      },
      userInvitation: {
        emailSubject: "Your shop account on uniqueideas.in",
        emailBody:
          "Your shop has been approved on uniqueideas.in.<br><br>Sign in at https://uniqueideas.in/shop-account/ within 7 days, using this email address.<br>Temporary password: {####}<br><br>You will choose your own password when you sign in.<br><br>Account reference: {username}",
      },
      userVerification: {
        emailSubject: "Reset your uniqueideas.in password",
        emailBody: "Your code to reset your uniqueideas.in shop password is {####}. If you did not ask for this, ignore this email.",
      },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    const shopClient = shopPool.addClient("ShopWeb", {
      authFlows: { userPassword: true },
      generateSecret: false,
      preventUserExistenceErrors: true,
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(1),
      disableOAuth: true,
      // shops can't change the email address their account was approved with
      writeAttributes: new cognito.ClientAttributes().withStandardAttributes({ fullname: true }),
    });
    const shopsFn = new nodejs.NodejsFunction(this, "ShopsFn", {
      entry: path.join(__dirname, "..", "lambda", "interest", "shops.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 256,
      timeout: cdk.Duration.seconds(15),
      architecture: lambda.Architecture.ARM_64,
      environment: {
        INTEREST_TABLE: table.tableName,
        ALERT_TOPIC_ARN: topic.topicArn,
        INSIGHTS_TOKEN_PARAM: tokenParam,
        USER_POOL_ID: shopPool.userPoolId,
        ALLOWED_ORIGINS: "https://uniqueideas.in,http://localhost:3100",
        IP_SALT: process.env.IP_SALT ?? "idf-default-salt-change-me",
      },
      bundling: { minify: true, sourceMap: false, externalModules: ["@aws-sdk/*"] },
    });
    table.grantReadWriteData(shopsFn);
    topic.grantPublish(shopsFn);
    shopPool.grant(shopsFn, "cognito-idp:AdminCreateUser", "cognito-idp:AdminDeleteUser");
    shopsFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter${tokenParam}`],
      })
    );

    // Public wishlists: no account, edited with a private link
    const wishFn = new nodejs.NodejsFunction(this, "WishlistsFn", {
      entry: path.join(__dirname, "..", "lambda", "interest", "wishlists.ts"),
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      architecture: lambda.Architecture.ARM_64,
      environment: {
        INTEREST_TABLE: table.tableName,
        ALERT_TOPIC_ARN: topic.topicArn,
        INSIGHTS_TOKEN_PARAM: tokenParam,
        ALLOWED_ORIGINS: "https://uniqueideas.in,http://localhost:3100",
        IP_SALT: process.env.IP_SALT ?? "idf-default-salt-change-me",
      },
      bundling: { minify: true, sourceMap: false, externalModules: ["@aws-sdk/*"] },
    });
    table.grantReadWriteData(wishFn);
    topic.grantPublish(wishFn);
    wishFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter${tokenParam}`],
      })
    );

    topic.grantPublish(fn);
    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [
          `arn:aws:ssm:${this.region}:${this.account}:parameter${ssmPrefix}/whatsapp-access-token`,
          `arn:aws:ssm:${this.region}:${this.account}:parameter${ssmPrefix}/whatsapp-phone-id`,
          `arn:aws:ssm:${this.region}:${this.account}:parameter${ssmPrefix}/whatsapp-business-number`,
        ],
      })
    );

    const api = new apigw.HttpApi(this, "InterestApi", {
      apiName: "ideafactory-interest",
      corsPreflight: {
        allowOrigins: ["https://uniqueideas.in", "http://localhost:3100"],
        allowMethods: [apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.POST, apigw.CorsHttpMethod.OPTIONS],
        allowHeaders: ["Content-Type", "Authorization"],
        maxAge: cdk.Duration.hours(1),
      },
      createDefaultStage: true,
    });
    const integration = new integrations.HttpLambdaIntegration("InterestIntegration", fn);
    for (const route of ["/interest", "/suggest"]) {
      api.addRoutes({ path: route, methods: [apigw.HttpMethod.POST], integration });
    }
    const demand = new integrations.HttpLambdaIntegration("DemandIntegration", demandFn);
    for (const route of ["/event", "/partner"]) {
      api.addRoutes({ path: route, methods: [apigw.HttpMethod.POST], integration: demand });
    }
    api.addRoutes({ path: "/popular", methods: [apigw.HttpMethod.GET], integration: demand });
    api.addRoutes({ path: "/insights", methods: [apigw.HttpMethod.GET], integration: demand });

    const shops = new integrations.HttpLambdaIntegration("ShopsIntegration", shopsFn);
    const shopSignIn = new authorizers.HttpUserPoolAuthorizer("ShopSignIn", shopPool, { userPoolClients: [shopClient] });
    api.addRoutes({ path: "/listings", methods: [apigw.HttpMethod.GET], integration: shops });
    api.addRoutes({ path: "/owner/shops", methods: [apigw.HttpMethod.GET, apigw.HttpMethod.POST], integration: shops });
    api.addRoutes({ path: "/shop/me", methods: [apigw.HttpMethod.GET], integration: shops, authorizer: shopSignIn });
    for (const route of ["/shop/listing", "/shop/listing/delete"]) {
      api.addRoutes({ path: route, methods: [apigw.HttpMethod.POST], integration: shops, authorizer: shopSignIn });
    }

    const wishlists = new integrations.HttpLambdaIntegration("WishlistsIntegration", wishFn);
    for (const route of ["/wishlist", "/owner/wishlists"]) {
      api.addRoutes({ path: route, methods: [apigw.HttpMethod.GET, apigw.HttpMethod.POST], integration: wishlists });
    }

    new cdk.CfnOutput(this, "InterestApiUrl", { value: api.apiEndpoint });
    new cdk.CfnOutput(this, "ShopClientId", { value: shopClient.userPoolClientId });
    new cdk.CfnOutput(this, "InterestTableName", { value: table.tableName });
  }
}
