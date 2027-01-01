/**
 * Gift types we point people to on other sites. These are kinds of gift, not specific products,
 * so we never quote a price or a rating for them.
 */
export interface GiftIdea {
  id: string;
  name: string;
  why: string;
  /** What to search for on the shop's site. */
  query: string;
  /** Roughly the least you need to spend in rupees to get a decent one. Used for filtering, never shown as a price. */
  from: number;
  people: string[];
  /** Empty means it suits any occasion. */
  occasions: string[];
  likes: string[];
  shops: string[];
  /** Takes time to make or arrange, so it is left out when the gift is needed within a week. */
  slow?: boolean;
}

const P = {
  him: 'unique-gifts-for-him', her: 'unique-gifts-for-her', wife: 'unique-gifts-for-wife', gf: 'unique-gifts-for-girlfriend',
  parents: 'unique-gifts-for-parents', gp: 'unique-gifts-for-grandparents', kids: 'unique-gifts-for-kids',
  baby: 'unique-gifts-for-newborn-baby', teacher: 'unique-gifts-for-teacher',
};
const O = {
  bday: 'unique-gifts-for-birthday', anniv: 'unique-anniversary-gifts', wed: 'unique-wedding-gifts',
  diwali: 'unique-diwali-gifts', rakhi: 'unique-rakhi-gifts',
};
const women = [P.her, P.wife, P.gf];
const adults = [P.him, ...women];
const grown = [...adults, P.parents, P.teacher];
const mkt = ['amazon', 'flipkart'];

export const giftIdeas: GiftIdea[] = [
  { id: 'indoor-plant', name: 'An indoor plant in a good pot', why: 'It lasts for years and needs only a few minutes a week. Choose a snake plant or a pothos for someone who forgets to water.', query: 'indoor plant with ceramic pot', from: 300, people: [...grown, P.gp], occasions: [O.bday, O.wed, O.diwali, O.anniv], likes: ['plants', 'home'], shops: mkt },
  { id: 'herb-kit', name: 'A kitchen herb growing kit', why: 'Fresh tulsi, mint or basil on the windowsill, and something to check on each morning.', query: 'kitchen herb garden kit', from: 400, people: [...women, P.parents, P.gp, P.teacher, P.kids], occasions: [O.bday, O.diwali], likes: ['plants', 'cooking'], shops: mkt },
  { id: 'journal-pen', name: 'A refillable journal and a good pen', why: 'Useful every day, and easy to make personal with a note on the first page.', query: 'refillable leather journal', from: 400, people: [...adults, P.teacher, P.parents], occasions: [O.bday, O.rakhi, O.anniv], likes: ['books', 'art'], shops: [...mkt, 'etsy'] },
  { id: 'book-set', name: 'A book by an author they already love', why: 'Ask for the last book they finished, then buy a different one by the same writer.', query: 'bestselling books box set', from: 250, people: [...grown, P.gp], occasions: [O.bday, O.rakhi], likes: ['books'], shops: mkt },
  { id: 'reading-light', name: 'A rechargeable reading light', why: 'Small, practical, and kind to the person asleep next to them.', query: 'rechargeable book reading light', from: 400, people: [...grown, P.gp], occasions: [O.bday, O.anniv], likes: ['books', 'tech'], shops: mkt },
  { id: 'masala-dabba', name: 'A wooden or brass masala dabba', why: 'They will use it daily, and a well made one stays in the family.', query: 'wooden masala dabba spice box', from: 700, people: [P.wife, P.parents, P.gp, P.her], occasions: [O.wed, O.diwali, O.anniv], likes: ['cooking', 'home'], shops: [...mkt, 'etsy'] },
  { id: 'coffee-kit', name: 'A pour-over or South Indian filter coffee set', why: 'It turns a habit into a small ritual. Add a bag of beans from an Indian estate.', query: 'filter coffee maker gift set', from: 600, people: [...grown], occasions: [O.bday, O.anniv, O.wed, O.rakhi], likes: ['cooking', 'home'], shops: mkt },
  { id: 'tea-sampler', name: 'A tea sampler from Darjeeling, Assam and Nilgiri', why: 'Easy to share, easy to post, and a change from another box of sweets.', query: 'assorted Indian tea gift box', from: 350, people: [...grown, P.gp], occasions: [O.diwali, O.rakhi, O.bday], likes: ['cooking'], shops: mkt },
  { id: 'baking-kit', name: 'A starter baking set', why: 'Scales, a tin and measuring cups take away the excuses for someone who keeps saying they will try.', query: 'baking starter kit', from: 700, people: [...women, P.him, P.kids], occasions: [O.bday], likes: ['cooking'], shops: mkt },
  { id: 'bluetooth-speaker', name: 'A small Bluetooth speaker', why: 'Good for the kitchen, the balcony or a trip. Load a playlist you made first.', query: 'portable bluetooth speaker', from: 900, people: [...grown], occasions: [O.bday, O.rakhi, O.anniv], likes: ['music', 'tech', 'travel'], shops: mkt },
  { id: 'kalimba', name: 'A kalimba', why: 'The easiest instrument to sound good on in the first hour, even for someone who has never played.', query: 'kalimba 17 keys', from: 600, people: [...adults, P.kids, P.teacher], occasions: [O.bday, O.rakhi], likes: ['music'], shops: mkt },
  { id: 'retro-radio', name: 'A retro-style radio', why: 'Familiar knobs, no app, and the old stations they already know.', query: 'retro fm radio bluetooth', from: 1000, people: [P.parents, P.gp, P.him], occasions: [O.bday, O.anniv, O.diwali], likes: ['music', 'home'], shops: mkt },
  { id: 'digital-frame', name: 'A digital photo frame', why: 'Load it with family pictures before you wrap it, so it works the moment it is switched on.', query: 'digital photo frame', from: 3000, people: [P.parents, P.gp, P.wife], occasions: [O.anniv, O.bday, O.diwali, O.wed], likes: ['tech', 'home'], shops: mkt },
  { id: 'tracker-tag', name: 'A tracker tag for keys and bags', why: 'For the person who is always looking for something. Check that it works with their phone.', query: 'bluetooth tracker tag for keys', from: 700, people: [P.him, P.her, P.wife, P.gf, P.parents], occasions: [O.bday, O.rakhi], likes: ['tech', 'travel'], shops: mkt },
  { id: 'desk-lamp', name: 'An adjustable desk lamp', why: 'Anyone who works or studies at home notices the difference the same evening.', query: 'adjustable led desk lamp', from: 700, people: [P.him, P.her, P.teacher, P.kids], occasions: [O.bday, O.rakhi], likes: ['tech', 'home', 'books'], shops: mkt },
  { id: 'watercolours', name: 'A travel watercolour set', why: 'Small enough for a bag, and good enough that they will not outgrow it in a week.', query: 'travel watercolour set with brush', from: 400, people: [...adults, P.kids, P.teacher], occasions: [O.bday, O.rakhi], likes: ['art', 'travel'], shops: mkt },
  { id: 'block-print-kit', name: 'A block printing kit', why: 'Carved wooden blocks and fabric paint make an afternoon activity with something to keep at the end.', query: 'block printing kit wooden blocks', from: 500, people: [...women, P.kids, P.teacher, P.parents], occasions: [O.bday, O.diwali], likes: ['art'], shops: [...mkt, 'etsy'] },
  { id: 'pottery-class', name: 'A pottery class', why: 'You get an afternoon together and they get a bowl to show for it.', query: 'pottery workshop near me', from: 1000, people: [...adults, P.parents, P.teacher], occasions: [O.bday, O.anniv], likes: ['art'], shops: ['maps'], slow: true },
  { id: 'cooking-class', name: 'A cooking or baking class', why: 'Best for someone who already enjoys it. Book two places and go along.', query: 'cooking class near me', from: 1000, people: [...adults, P.parents], occasions: [O.bday, O.anniv, O.wed], likes: ['cooking'], shops: ['maps'], slow: true },
  { id: 'spa-day', name: 'A massage or spa visit', why: 'For someone who never books one for themselves. Let them choose the day.', query: 'spa near me', from: 1500, people: [...women, P.him, P.parents], occasions: [O.bday, O.anniv], likes: ['fitness'], shops: ['maps'] },
  { id: 'yoga-mat', name: 'A cork or natural rubber yoga mat', why: 'A better grip than a basic mat, and it lasts longer.', query: 'cork yoga mat', from: 1000, people: [...adults, P.parents], occasions: [O.bday, O.rakhi], likes: ['fitness'], shops: mkt },
  { id: 'foam-roller', name: 'A foam roller or massage ball set', why: 'Cheap relief for runners, gym-goers and people who sit all day.', query: 'foam roller massage ball set', from: 500, people: [P.him, P.her, P.wife, P.gf], occasions: [O.bday, O.rakhi], likes: ['fitness'], shops: mkt },
  { id: 'insulated-bottle', name: 'An insulated steel bottle', why: 'Useful to nearly everyone, and many sellers will engrave a name.', query: 'insulated steel water bottle personalised', from: 500, people: [...grown, P.kids], occasions: [O.bday, O.rakhi, O.diwali], likes: ['fitness', 'travel'], shops: mkt },
  { id: 'packing-cubes', name: 'A set of packing cubes', why: 'People who travel a lot rarely buy these for themselves, then never pack without them.', query: 'packing cubes set for travel', from: 500, people: [...adults, P.parents], occasions: [O.bday, O.wed, O.rakhi], likes: ['travel'], shops: mkt },
  { id: 'scratch-map', name: 'A scratch-off map of India', why: 'They mark the states they have visited, and it gives you both the next trip to plan.', query: 'scratch off map of India', from: 400, people: [...adults, P.kids, P.parents], occasions: [O.bday, O.anniv, O.wed, O.rakhi], likes: ['travel', 'home'], shops: mkt },
  { id: 'brass-diya', name: 'A brass diya or urli', why: 'It comes out every year, which makes it a better Diwali gift than anything that gets eaten.', query: 'brass urli diya', from: 500, people: [P.parents, P.gp, P.wife, P.her, P.teacher], occasions: [O.diwali, O.wed], likes: ['spiritual', 'home'], shops: [...mkt, 'etsy'] },
  { id: 'incense-set', name: 'A natural incense and holder set', why: 'A small daily pleasure for anyone with a morning prayer or a quiet evening routine.', query: 'natural incense gift set with holder', from: 250, people: [P.parents, P.gp, P.her, P.teacher], occasions: [O.diwali, O.bday], likes: ['spiritual', 'home'], shops: mkt },
  { id: 'large-print-puzzles', name: 'Large-print puzzle books', why: 'Sudoku or word searches that do not need reading glasses or a phone.', query: 'large print sudoku word search book', from: 200, people: [P.gp, P.parents], occasions: [O.bday], likes: ['books'], shops: mkt },
  { id: 'heating-wrap', name: 'An electric heating pad', why: 'Real comfort for a stiff back or knees. Check with them first if they have a health condition.', query: 'electric heating pad for back', from: 600, people: [P.parents, P.gp], occasions: [O.bday, O.diwali, O.anniv], likes: ['fitness', 'home'], shops: mkt },
  { id: 'handloom-stole', name: 'A handloom stole or shawl', why: 'Light to post and hard to get wrong on size. Look for the weave named, such as Pashmina, Kullu or Chanderi.', query: 'handloom stole for women', from: 600, people: [...women, P.parents, P.gp, P.teacher], occasions: [O.diwali, O.anniv, O.bday, O.rakhi], likes: ['fashion'], shops: [...mkt, 'etsy'] },
  { id: 'silver-jewellery', name: 'Simple silver jewellery', why: 'Look at what they wear now and match the style. Check for a 925 hallmark.', query: '925 silver minimal jewellery', from: 900, people: women, occasions: [O.anniv, O.bday, O.rakhi], likes: ['fashion'], shops: [...mkt, 'etsy'] },
  { id: 'leather-wallet', name: 'A slim leather card holder', why: 'A small upgrade on something used several times a day. Initials make it personal.', query: 'slim leather card holder for men', from: 500, people: [P.him, P.teacher], occasions: [O.bday, O.rakhi, O.anniv], likes: ['fashion', 'travel'], shops: [...mkt, 'etsy'] },
  { id: 'building-set', name: 'An open-ended building set', why: 'Blocks or magnetic tiles get used for years because there is no single right answer.', query: 'magnetic tiles building set for kids', from: 800, people: [P.kids], occasions: [O.bday, O.diwali, O.rakhi], likes: ['learning'], shops: mkt },
  { id: 'science-kit', name: 'A science experiment kit', why: 'Look for reusable tools rather than one-time experiments, and check the age on the box.', query: 'science experiment kit for kids', from: 500, people: [P.kids], occasions: [O.bday, O.rakhi], likes: ['learning', 'tech'], shops: mkt },
  { id: 'family-board-game', name: 'A board game the family can play', why: 'It gets everyone off their phones. Choose one that takes under an hour.', query: 'family board game', from: 400, people: [P.kids, P.him, P.her, P.parents], occasions: [O.bday, O.diwali, O.rakhi], likes: ['learning', 'home'], shops: mkt },
  { id: 'picture-books', name: 'Indian picture books', why: 'Stories and faces that feel like home, in English or their own language.', query: 'Indian picture books for children', from: 200, people: [P.kids, P.baby], occasions: [O.bday, O.rakhi], likes: ['books', 'learning'], shops: mkt },
  { id: 'muslin-swaddles', name: 'Soft muslin swaddles', why: 'New parents never have enough. They double as burp cloths, covers and sunshades.', query: 'organic muslin swaddle set', from: 500, people: [P.baby], occasions: [], likes: ['home'], shops: mkt },
  { id: 'handprint-kit', name: 'A baby handprint and footprint kit', why: 'It records a size that will be gone in a month. Choose one labelled safe for newborn skin.', query: 'baby handprint footprint kit', from: 400, people: [P.baby], occasions: [], likes: ['art', 'home'], shops: mkt },
  { id: 'couple-mugs', name: 'A pair of handmade ceramic mugs', why: 'Everyday objects get remembered more than showpieces. Pick two that are related, not identical.', query: 'handmade ceramic mug set of 2', from: 600, people: [P.wife, P.gf, P.him, P.parents], occasions: [O.wed, O.anniv], likes: ['home', 'cooking'], shops: [...mkt, 'etsy'] },
  { id: 'bedding', name: 'A good cotton bedsheet set', why: 'Every home uses it, few people gift it, and block-printed cotton from Jaipur looks special.', query: 'jaipuri cotton double bedsheet set', from: 800, people: [P.parents, P.wife], occasions: [O.wed, O.diwali, O.anniv], likes: ['home'], shops: mkt },
  { id: 'star-map', name: 'A star map of a date that matters', why: 'It shows the night sky from the evening you met or married.', query: 'personalised star map print', from: 700, people: [P.wife, P.gf, P.him, P.parents], occasions: [O.anniv, O.wed, O.bday], likes: ['art', 'home'], shops: ['etsy', 'amazon'], slow: true },
  { id: 'family-portrait', name: 'An illustrated family portrait', why: 'Made from a photo you choose. Send the artist a clear picture and allow two weeks.', query: 'custom illustrated family portrait from photo', from: 1000, people: [P.parents, P.gp, P.wife, P.teacher], occasions: [O.anniv, O.wed, O.bday], likes: ['art', 'home'], shops: ['etsy'], slow: true },
  { id: 'thank-you-plant', name: 'A small desk plant with a thank-you note', why: 'Modest enough for school rules on gifts, and it stays on the desk all year.', query: 'small desk plant succulent with pot', from: 200, people: [P.teacher], occasions: [], likes: ['plants'], shops: mkt },
];
