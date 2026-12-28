// Used by the Worker and by the browser code.
export const short = 'k.njuregroup.in'; // the start of every short link. Changing it breaks links already shared.
// Ad-free clicks. Buyers pay on a Razorpay payment page. Its price field is ₹1 for a pack of 100 clicks:
// if you change the price there, change `clicks` here too.
export const adFree = { page: 'https://pages.razorpay.com/kurukku', clicks: 100, packs: [1, 10, 50, 100], most: 1000 };
// How long a free link shows one of the group's own sites before it goes on.
export const seconds = 10;
