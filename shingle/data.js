// Game content: careers, jobs, real-world playbook cards and story events.
// Money is in dollars. Add content here; the rules that use it live in sim.js.

import { STATES } from './states.js';
export { STATES };
export const CHECKED = 'December 2026';

// ---------- Playbook: what the player learns, with where each fact came from ----------
export const CARDS = {
  classes: { t: 'A class can be a business expense', b: 'If you work for yourself, a class that keeps up or improves the skills you use in your present work can generally be deducted. Training for a brand new line of work can’t. Save the receipt.', s: ['IRS Topic 513, Work-related education expenses', 'https://www.irs.gov/taxtopics/tc513'] },
  leadsafe: { t: 'Some skills need a certificate', b: 'If you’re paid to disturb paint in a home built before 1978, federal rules generally require your firm to be lead-safe certified, even if it’s only you. The firm also needs a certified renovator. A few states run their own version.', s: ['EPA, Lead Renovation, Repair and Painting Program', 'https://www.epa.gov/lead/lead-renovation-repair-and-painting-program'] },
  grow: { t: 'Grow one step at a time', b: 'Taking a job you don’t know how to do is a fast way to lose money and your good name. Learn it on small jobs or in a class first. Saying “not yet” is a real answer.', s: null },
  cushion: { t: 'Save up before you quit', b: 'A common rule of thumb is to have at least three months of living and business costs saved before you leave a job. Many people start on evenings and weekends first, and keep the paycheck until customers are steady.', s: ['U.S. Bank, How I did it: saved enough to quit my job', 'https://it03.usbank.com/financialiq/manage-your-business/starting-a-business/quit-your-job-to-start-a-business-how-to-save-enough.html'] },
  health: { t: 'You have 60 days to replace health insurance', b: 'If you leave a job and lose its health plan, even if you quit, you can sign up for a Marketplace plan. You get 60 days from the day that coverage ends. Miss it and you may wait for open enrollment.', s: ['HealthCare.gov, If you lose job-based coverage', 'https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/'] },
  hello: { t: 'Ask first, sell second', b: 'People hire someone they like and remember. Ask about their place and listen before you say what you do. Talking to strangers costs nothing but nerve, and it works from day one, before any ad does.', s: null },
  cooling: { t: 'Selling at someone’s door has rules', b: 'When you sell something for $25 or more at a person’s home, a federal rule generally gives them three business days to cancel. You must tell them, and give them a written notice with the contract. Many towns also want a permit to go door to door, and a “no soliciting” sign means no.', s: ['Federal Trade Commission, Cooling-Off Rule', 'https://consumer.ftc.gov/articles/buyers-remorse-ftcs-cooling-rule-may-help'] },
  structure: { t: 'Sole proprietor or LLC?', b: 'Do nothing and you are a sole proprietor: simple, but business debts and lawsuits can reach your own savings. An LLC is a separate legal thing that helps keep them apart. In Idaho, filing one online costs $100.', s: ['Idaho Secretary of State, LLC form', 'https://sos.idaho.gov/corp/llc_form.html'] },
  ein: { t: 'An EIN is free', b: 'An EIN is a tax ID for your business. The IRS gives it out online for free. Sites that charge for one are selling you a free form.', s: ['IRS, Get an EIN', 'https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number'] },
  annual: { t: 'File your annual report', b: 'An Idaho LLC files a short report every year by the end of its anniversary month. It costs nothing, but skip it and the state can dissolve your company on paper.', s: ['FindLaw, Forming an LLC in Idaho', 'https://www.findlaw.com/state/idaho-law/forming-an-llc-in-idaho.html'] },
  register: { t: 'Contractor registration', b: 'In Idaho, construction jobs of $2,000 or more, counting labor and materials, need contractor registration. Splitting a big job into small invoices does not get you around it. It is $120 for two years, and you must show liability insurance first.', s: ['Idaho DOPL, Contractors FAQ', 'https://dopl.idaho.gov/con/con-faq/'] },
  gl: { t: 'General liability insurance', b: 'It pays when your work damages property or hurts someone. Idaho contractors must carry at least $300,000 to register. Typical prices run from about $45 a month for low-risk work to about $162 for general contractors.', s: ['Insureon, insurance costs', 'https://www.insureon.com/contractor-business-insurance/cost'] },
  auto: { t: 'Your own car insurance may not cover work', b: 'If you drive for more than commuting and pleasure, you may need a commercial auto policy, or an add-on to your own. Ask your insurer before the first job, not after the first crash. And your name is on the truck, so drive like it.', s: ['Utah Insurance Department, Business use of your auto', 'https://insurance.utah.gov/consumers/auto/business-auto'] },
  comp: { t: 'Workers’ comp comes with employees', b: 'In Idaho, going without workers’ comp when you need it can cost $25 a day, or $2 a day per employee if that is more. It is also a misdemeanor, and you can owe the medical bills yourself.', s: ['Idaho Industrial Commission', 'https://iic.idaho.gov/employer-compliance-division/'] },
  taxes: { t: 'Taxes come four times a year', b: 'Nobody withholds tax for you now. Self-employment tax is 15.3%, and income tax goes on top. If you expect to owe $1,000 or more, you generally pay in April, June, September and January. Move part of every payment into a tax account the day it lands.', s: ['IRS, Self-employment tax', 'https://www.irs.gov/taxtopics/tc554'] },
  draw: { t: 'Paying yourself is not an expense', b: 'For a sole proprietor or a one-owner LLC taxed the usual way, money you take home does not lower your tax bill. You are taxed on the profit, not on what is left in the account.', s: ['IRS, Tax guide for small business', 'https://www.irs.gov/publications/p334'] },
  margin: { t: 'Markup is not margin', b: 'A job costs you $800 and you add 25%. You charge $1,000 and keep $200, which is only a 20% margin. Price from every cost, including your own time and your monthly bills.', s: null },
  deposit: { t: 'Deposits pay for materials', b: 'If you buy materials with your own money, you are lending it to your customer. A deposit means their money starts the job. Some states cap deposits, so check yours.', s: null },
  contract: { t: 'Put it in writing', b: 'A short written contract says what is included, what is not, the price and when payment is due. Most fights with customers are about something nobody wrote down.', s: null },
  change: { t: 'Change orders', b: 'When the customer adds work, write down the extra price and get a signature before you do it. “While you’re here, could you just…” is how profit disappears.', s: null },
  cashflow: { t: 'Profit is not cash', b: 'You can be profitable on paper and still miss a bill, because the money has not arrived. Know who owes you, how much, and when it is due.', s: null },
  sub: { t: 'Working as a subcontractor', b: 'Bigger companies can keep you busy without advertising. In return they set the price, want your insurance certificate, and often pay 30 days or more after the work is done.', s: null },
  lien: { t: 'Lien rights have a clock', b: 'If you improve someone’s property and are not paid, you may be able to record a claim against it. In Idaho the usual deadline is 90 days, and general contractors must give homeowners a written disclosure on larger home jobs.', s: ['Idaho Code 45-507', 'https://legislature.idaho.gov/statutesrules/idstat/Title45/T45CH5/SECT45-507/'] },
  lead: { t: 'Old paint can mean lead', b: 'Paid work that disturbs paint in most homes built before 1978 needs an EPA-certified firm. Certification costs $300 and lasts five years. Fines can run to tens of thousands of dollars per violation.', s: ['EPA, Lead renovation rule', 'https://www.epa.gov/enforcement/lead-renovation-repair-and-painting-rule'] },
  reviews: { t: 'Never buy reviews', b: 'A federal rule bans fake reviews, with penalties of up to $53,088 for each violation. Ask every real, happy customer instead. It is free and it works.', s: ['FTC, Consumer Reviews Rule Q&A', 'https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers'] },
  cooling: { t: 'The three-day cancel rule', b: 'When you sell in someone’s home, the customer can often cancel within three business days. The federal rule covers many home sales of $25 or more, with exceptions, and you must tell them about it.', s: ['FTC, Cooling-Off Rule', 'https://consumer.ftc.gov/articles/buyers-remorse-ftcs-cooling-rule-may-help'] },
  ads: { t: 'Know your cost per lead', b: 'Search ads charge you even when nobody hires you. Recent averages: about $47 a lead for cleaning, $91 across home services and $166 for remodeling. If you win one lead in three, a customer costs three times that.', s: ['LocaliQ, home services ad benchmarks', 'https://localiq.com/blog/home-services-search-advertising-benchmarks/'] },
  mold: { t: 'Mold work has few rules, so prove yourself', b: 'Idaho’s health department says there are no state or federal rules for mold cleanup. Your training and your written report are what set you apart from someone with a spray bottle. Other states do license this work.', s: ['Idaho Health and Welfare, Mold', 'https://healthandwelfare.idaho.gov/node/130'] },
  food: { t: 'Food trucks need the health district', b: 'Around Boise, a mobile food license runs $80 to $100 a year, plus $100 for plan review, and you must pass an inspection before you open. You also collect sales tax. The seller’s permit is free.', s: ['Central District Health, food fees', 'https://cdh.idaho.gov/eh-food-fees.php'] },
  spray: { t: 'Spraying weeds for pay takes a license', b: 'Mowing does not need one. Applying weed killer for customers generally does. Idaho’s Department of Agriculture lists the professional applicator license at $300.', s: ['Idaho Department of Agriculture', 'https://agri.idaho.gov/pesticides/pesticide-applicator-forms/'] },
  scope: { t: 'Scope creep', b: '“One more tiny revision” is unpaid work. Say how many rounds are included and what the next one costs before you start.', s: null },
  hire: { t: 'What a worker really costs', b: 'A wage is only the start. Add payroll tax, workers’ comp, training and slow weeks. Hire when you are turning away work, not when you hope to have some.', s: null },
  ten99: { t: 'Paying other people', b: 'Pay a subcontractor $2,000 or more in 2026 and you generally send them a 1099 form. Calling a real employee a “1099 worker” to save money can bring back taxes and penalties.', s: ['IRS, 1099 instructions', 'https://www.irs.gov/pub/irs-prior/i1099mec--2026.pdf'] },
  visit: { t: 'See the job before you price it', b: 'A price given over the phone is a guess. Go look, measure, take photos and ask what’s been tried before. An hour there can save you a week of free work, and people hire someone they’ve met more often than a voice on the phone.', s: null },
  haggle: { t: 'Trade, don’t just discount', b: 'When a customer wants a lower price, take something out of the job. Dropping the price for the same work teaches them your first number was padded.', s: null },
  costing: { t: 'Check every job afterward', b: 'Compare what you guessed with what the job really took: materials, days and dollars per hour. Do it every time and your estimates get better. Skip it and you repeat the same mistake for years.', s: null },
  pnl: { t: 'Read your profit and loss', b: 'Once a month, list what came in, then take away materials, then bills. What’s left is profit. It’s what taxes are based on, and it’s where your own pay has to come from. If your pay is bigger than your profit, you’re living off your savings.', s: null },
  callback: { t: 'Callbacks cost you twice', b: 'When work isn’t right, you go back and fix it for free. You lose that day, and the paying job you could have done instead. Slowing down the first time is cheaper.', s: null },
  cards: { t: 'Card fees come out of your pocket', b: 'Customers like paying by card, and processors commonly keep around 3% of the total. On a $5,000 job that’s about $150. Build it into your price, or offer a check or bank transfer.', s: null },
  odds: { t: 'The real odds', b: 'About one in five new businesses closes in the first year, and roughly half are gone after five. Running out of cash is the classic way to go.', s: ['SBA, small business FAQ', 'https://advocacy.sba.gov/wp-content/uploads/2021/12/Small-Business-FAQ-Revised-December-2021.pdf'] },
  rival: { t: 'You can’t win a race to the bottom', b: 'Someone will always be cheaper. Sell being on time, insured and easy to deal with, and let the bargain hunters go.', s: null },
};

// ---------- Careers ----------
// job: [name, material cost, days, fair price, mini-game, minimum reputation]
// ---------- State rules ----------
const usd = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 });
export const stateOf = s => STATES[s?.state] || STATES.ID;
export const REG_GUESS = 200, BIGGEST = 24800; // stand-in fee where the source lists none; the priciest quote the game allows
export const regFee = s => stateOf(s).reg?.fee ?? REG_GUESS;
export const regApplies = st => !!st.reg && st.reg.min < BIGGEST;
export const regJobs = ({ min, op, per }) => !min ? 'every job' : per === 'year' ? `anyone whose jobs add up to ${op === 'ge' ? `${usd(min)} or more` : `more than ${usd(min)}`} in a year` : op === 'ge' ? `jobs of ${usd(min)} or more` : `jobs over ${usd(min)}`;
export const yearly = st => st.rep == null ? 'no yearly report' : st.rep ? `${usd(st.rep)} every ${st.per > 1 ? 'two years' : 'year'}` : 'a free yearly report';
function regRule(st) {
  const R = st.reg;
  if (regApplies(st)) return `${st.n} requires a contractor ${R.kind} for ${regJobs(R)}. ${R.fee ? `Expect to pay about ${usd(R.fee)} to get one.` : `Our source doesn’t list the fee, so the game charges ${usd(REG_GUESS)}.`}${R.gl ? ' You have to show liability insurance.' : ''} Plumbing, electrical and other trades have their own licenses, and your city may add rules.`;
  if (R) return `${st.n} requires a contractor license for jobs of ${usd(R.min)} or more, which is bigger than anything in this game. Trades like plumbing and electrical have their own rules at any size.`;
  if (st.n === 'Wisconsin') return 'Wisconsin sets no dollar limit, but you need a Dwelling Contractor certification to pull a building permit on a one- or two-family home.';
  return `${st.n} has no statewide license for general home improvement. Your city or county may still want one, and trades like plumbing and electrical often have their own rules. Call city hall before your first job.`;
}
// A lesson, reworded for the state the player picked
export function cardFor(id, s) {
  const c = CARDS[id], st = stateOf(s), here = st.n;
  if (id === 'structure') return { ...c, b: c.b.replace(/In Idaho.*$/, `In ${here}, filing one costs ${usd(st.llc)}, then ${yearly(st)}.${st.y1 - st.llc >= 15 ? ` With other required charges, the first year comes to about ${usd(st.y1)}.` : ''}${st.news ? ' You may also have to publish a newspaper notice, which costs extra.' : ''}`), s: [st.office, st.url] };
  if (id === 'annual') return st.n === 'Idaho' ? c : { ...c, b: `In ${here}, an LLC pays ${st.rep ? usd(st.rep) : 'nothing'} every ${st.per > 1 ? 'two years' : 'year'} for its report and any minimum LLC tax. Skip it and the state can charge penalties or dissolve your company on paper. The first one is often due the year after you start. The game asks for it in year one, so you build the habit.`, s: [st.office, st.url] };
  if (id === 'register') return st.n === 'Idaho' ? c : { ...c, t: st.reg?.kind === 'registration' ? c.t : 'Contractor license', b: regRule(st), s: [`${here}, contractor rules`, st.regUrl] };
  if (id === 'hire') return { ...c, b: `${c.b} The minimum wage in ${here} is $${st.wage.toFixed(2)} an hour for 2027, before any higher city rate.` };
  if (st.n !== 'Idaho' && /Idaho|Boise/.test(c.b)) return { ...c, b: `${c.b} That’s Idaho’s version. Check how ${here} does it.` };
  return c;
}

// ---------- Careers ----------
// What each trade has you learn. Each skill grows when you do its tasks (see work.js), on a job or in a class
export const SKILLS = {
  remodel: [{ id: 'wood', n: 'Carpentry', of: 'rot deck nails screws cut studs demo' }, { id: 'walls', n: 'Drywall and paint', of: 'mud sand tape paint stain' }, { id: 'pipe', n: 'Plumbing', of: 'leaks pipes caulk' }, { id: 'tile', n: 'Tile and cabinets', of: 'tiles cabs' }],
  mold: [{ id: 'inspect', n: 'Inspection', of: 'crawl meter samples' }, { id: 'dry', n: 'Drying', of: 'wet fans humid drips' }, { id: 'clean', n: 'Mold removal', of: 'scrub vac toss' }, { id: 'seal', n: 'Containment', of: 'seal duct cutwall boxes' }],
  clean: [{ id: 'floors', n: 'Floors', of: 'vacuum mop stains' }, { id: 'kitchen', n: 'Kitchens', of: 'dishes grease steam' }, { id: 'detail', n: 'Glass and dusting', of: 'windows dust' }, { id: 'order', n: 'Room setup', of: 'tidy recycle room towels restock' }],
  lawn: [{ id: 'grass', n: 'Lawn care', of: 'mow edge leaves sod' }, { id: 'plants', n: 'Plants and beds', of: 'weeds compost mulch shape trim plan' }, { id: 'water', n: 'Sprinklers', of: 'line sprink press' }, { id: 'stone', n: 'Stonework', of: 'wall' }],
  food: [{ id: 'grill', n: 'Grill and fryer', of: 'flip fryer grill scrape' }, { id: 'prep', n: 'Prep and sauces', of: 'prep chop sauce build' }, { id: 'bake', n: 'Baking and buffets', of: 'ice tray sweets' }, { id: 'serve', n: 'Service', of: 'rush callback flies power' }],
  web: [{ id: 'code', n: 'Coding', of: 'hunt bugs load' }, { id: 'design', n: 'Design', of: 'draw center colors' }, { id: 'client', n: 'Working with clients', of: 'brief keep notes' }, { id: 'pages', n: 'Pages and stores', of: 'page checkout spam' }],
};
// Skill levels a bigger job asks for. Anything not listed is open from day one
export const NEEDS = {
  'Rebuild a deck': { wood: 2 },
  'Remodel a bathroom': { pipe: 2, tile: 2 },
  'Remodel a kitchen': { wood: 3, tile: 3 },
  'Add a room to a house': { wood: 4, walls: 4 },
  'Clear a crawl space': { clean: 2 },
  'Clean a whole attic': { clean: 3, seal: 2 },
  'Restore a flooded house': { dry: 3, seal: 3 },
  'Clear the mold from a school': { clean: 4, inspect: 4 },
  'Clean up after a remodel': { floors: 2 },
  'Clean a small office': { floors: 2, order: 2 },
  'Reset six vacation rentals': { order: 3, floors: 3 },
  'Get a new hotel ready to open': { order: 4, detail: 4 },
  'Fix a sprinkler system': { water: 2 },
  'Lay new sod': { grass: 3 },
  'Redo a whole backyard': { plants: 3, water: 3, stone: 2 },
  'Landscape a new city park': { grass: 4, plants: 4, stone: 3 },
  'Company lunch for 80': { prep: 2 },
  'Wedding dinner': { prep: 3, bake: 2 },
  'Three-day festival': { serve: 3, grill: 3 },
  'Feed a week-long county fair': { serve: 4, grill: 4 },
  'Build a small business site': { pages: 2 },
  'Set up an online store': { code: 3, pages: 2 },
  'Rebrand a restaurant group': { design: 3, client: 3 },
  'Build the city library’s website': { code: 4, client: 4 },
};
export const LEVELS = ['', 'Beginner', 'Handy', 'Skilled', 'Expert', 'Master'];

export const CAREERS = [
  { id: 'remodel', name: 'Remodeling contractor', short: 'Remodeling', level: 'Hard', cash: 9000, car: 'truck', hue: '#f26b3a', gl: 162, bills: 420, cpl: 166, lead: .75,
    pitch: 'Big checks, big materials bills, and a surprise behind every wall.', reqs: ['register'],
    jobs: [['Patch and paint a room', 130, 1, 640, 0], ['Hang a new door', 290, 1, 850, 0], ['Repair a fence', 210, 1, 780, 0], ['Rebuild a deck', 2050, 3, 3900, 2.4], ['Remodel a bathroom', 4700, 6, 8200, 3.2], ['Remodel a kitchen', 9900, 9, 15500, 3.9], ['Add a room to a house', 15500, 12, 28500, 4.1]],
    sub: ['Hang drywall on a new build', 60, 2, 1050] },
  { id: 'mold', name: 'Mold and water damage pro', short: 'Mold and water', level: 'Medium', cash: 6500, car: 'van', hue: '#2f7de1', gl: 162, bills: 640, cpl: 91, lead: .58,
    pitch: 'Emergency calls, crawl spaces, and customers who are already having a bad day.', reqs: ['register'],
    jobs: [['Inspect and write a report', 25, 1, 480, 0], ['Dry out a wet basement', 260, 2, 1450, 0], ['Clean a moldy bathroom', 160, 1, 890, 0], ['Clear a crawl space', 1250, 3, 3400, 2.5], ['Clean a whole attic', 2500, 5, 5600, 3.2], ['Restore a flooded house', 8800, 9, 14800, 3.9], ['Clear the mold from a school', 11500, 12, 21500, 4.1]],
    sub: ['Dry-out for a big restoration company', 60, 2, 980] },
  { id: 'clean', name: 'House cleaning company', short: 'Cleaning', level: 'Easy', cash: 3500, car: 'hatchback-sports', hue: '#18a7b5', gl: 59, bills: 210, cpl: 47, lead: 1.15,
    pitch: 'Cheap to start and steady once customers trust you with the key.', reqs: [],
    jobs: [['Standard house clean', 15, 1, 290, 0], ['Deep clean a kitchen', 25, 1, 360, 0], ['Move-out clean', 40, 1, 440, 0], ['Clean up after a remodel', 90, 2, 980, 2.5], ['Clean a small office', 160, 2, 1050, 3], ['Reset six vacation rentals', 420, 5, 2500, 3.8], ['Get a new hotel ready to open', 950, 8, 5400, 4.1]],
    sub: ['Overflow work for a hotel', 30, 2, 520] },
  { id: 'lawn', name: 'Landscaping company', short: 'Landscaping', level: 'Medium', cash: 6500, car: 'truck-flat', hue: '#3aa655', gl: 63, bills: 290, cpl: 65, lead: 1.05, seasonal: true,
    pitch: 'Sunburn, loud machines, and a winter you had better save up for.', reqs: [],
    jobs: [['Mow and edge a yard', 20, 1, 340, 0], ['Pull weeds and lay mulch', 110, 1, 520, 0], ['Trim hedges', 15, 1, 390, 0], ['Fix a sprinkler system', 180, 1, 640, 2.4], ['Lay new sod', 1250, 2, 2300, 3], ['Redo a whole backyard', 5400, 7, 9400, 3.8], ['Landscape a new city park', 8400, 11, 17500, 4.1]],
    sub: ['Mow lots for a property manager', 40, 2, 620] },
  { id: 'food', name: 'Food truck', short: 'Food truck', level: 'Hard', cash: 9000, car: 'delivery', hue: '#e8453c', gl: 47, bills: 1750, cpl: 70, lead: 1.2,
    pitch: 'You love cooking. Now meet permits, propane and the lunch rush.', reqs: ['food'],
    jobs: [['Lunch stop at an office park', 270, 1, 690, 0], ['Birthday party', 310, 1, 820, 0], ['Brewery night', 330, 1, 910, 0], ['Company lunch for 80', 850, 1, 1650, 2.6], ['Wedding dinner', 2100, 3, 3900, 3.3], ['Three-day festival', 3900, 5, 6900, 3.8], ['Feed a week-long county fair', 7400, 8, 12900, 4.1]],
    sub: ['Cook for another caterer', 40, 2, 640] },
  { id: 'web', name: 'Web design studio', short: 'Web design', level: 'Easy', cash: 2500, car: 'sedan', hue: '#7a5cff', gl: 45, bills: 160, cpl: 70, lead: .85,
    pitch: 'Almost nothing to buy. The hard part is getting paid and saying no.', reqs: [],
    jobs: [['Fix a broken website', 0, 1, 380, 0], ['Design a logo', 10, 1, 420, 0], ['Build a one-page site', 30, 2, 1050, 0], ['Build a small business site', 190, 5, 2700, 2.6], ['Set up an online store', 700, 8, 5200, 3.3], ['Rebrand a restaurant group', 2100, 11, 9200, 3.9], ['Build the city library’s website', 2900, 14, 14200, 4.1]],
    sub: ['Overflow work for an agency', 0, 2, 700] },
];

// ---------- People ----------
export const HEROES = ['female-f', 'male-a', 'female-b', 'male-e', 'worker', 'female-e', 'male-f', 'female-c', 'male-b', 'builder', 'male-i', 'female-a', 'male-h', 'chef', 'female-g'];
export const FOLKS = [['female-a', 'Tasha'], ['female-d', 'Mrs. Pruitt'], ['male-b', 'Big Dale'], ['male-a', 'Andre'], ['female-c', 'Joy'], ['male-f', 'Marco'], ['female-b', 'Kelsey'], ['male-e', 'Mr. Finch'], ['female-e', 'Dr. Lin'], ['male-c', 'Officer Bud'], ['female-f', 'Pam'], ['worker', 'Luis'], ['male-e', 'Gary'], ['male-b', 'Kevin'], ['female-b', 'Rosa'], ['female-a', 'Denise'], ['walt', 'Walt']];
export const MENTOR = { c: 'male-g', n: 'Mack' };
export const RIVAL = { c: 'male-d', n: 'Rick, Lowest Bidder LLC' };

export const ASKS = [
  'How soon could you start?', 'My cousin was going to do it. That was in March.', 'I watched a video on it. Is it really that much work?', 'What would something like this cost, roughly?', 'The last person stopped answering my calls.', 'I need it done before my in-laws land.', 'Are you licensed and insured?', 'I found you online. Do you have any references?', 'I’m getting three quotes, just so you know.', 'It’s a small job. Well. You’ll see.', 'My neighbor says you’re good. She doesn’t like anyone.',
];

// What you find once you look closely. A site visit usually catches it. Otherwise it turns up on day one.
export const HIDDEN = {
  remodel: ['rotten wood underneath', 'an old repair that was never done right', 'nothing in the place is level or square'],
  mold: ['a second wet spot behind the wall', 'a slow leak that’s still running', 'soaked insulation nobody mentioned'],
  clean: ['pet stains under the furniture', 'years of grime baked on', 'twice the clutter they described'],
  lawn: ['a yard much bigger than they said', 'a heap of old junk in the brush', 'soggy ground that needs work first'],
  food: ['twenty more guests than they told you', 'no power hookup at the spot', 'three guests with serious food allergies'],
  web: ['no photos and no text ready', 'three bosses who don’t agree', 'a much longer wish list than they sent'],
};

// ---------- Story events ----------
// need(s): when it can happen. fx keys: cash, rep, days, lead, flag, card, insured (cost if uninsured), bill
// A choice with "odds" picks one outcome at random: [chance, text, fx]
const has = c => s => c.includes(s.career);
export const EVENTS = [
  // life outside the business
  { id: 'oldboss', w: 1, need: s => !s.dayjob && s.week > 4 && s.week < 30, who: ['female-e', 'Ms. Grant, your old boss'], t: '“Your desk is still empty. I could find another two dollars an hour.”', o: [
    { l: 'Thanks, but I’m good', r: 'Saying it out loud feels better than you expected.', fx: { rest: 1 } },
    { l: 'Do you need any work done?', r: 'She pauses. Actually, yes. Your old boss is now a customer.', fx: { lead: 1 } }] },
  { id: 'friend', w: 1, need: s => s.week > 3, who: ['male-f', 'Marco, your best friend'], t: 'His birthday is Saturday. You had planned to spend it on paperwork.', o: [
    { l: 'Go to the party', r: 'You laugh for the first time in two weeks.', fx: { cash: -40, rest: 1 }, odds: [[.45, 'His neighbor asks what you do, and then asks for your number.', { lead: 1 }], [.55, 'Nobody asks about work. That was the best part.', {}]] },
    { l: 'Do the paperwork', r: 'It’s done by nine. Marco says it’s fine. It’s a little bit not fine.', fx: {} }] },
  { id: 'flu', w: 2, need: s => !s.dayjob && s.week > 5, who: ['female-e', 'Dr. Lin'], t: 'You wake up with a fever. There’s no sick pay when the company is you.', o: [
    { l: 'Stay in bed', r: 'Two days gone, but you’re back on your feet.', fx: { days: -2, rest: 1 } },
    { l: 'Work through it', r: 'You sneeze on a customer. She mentions it to people.', fx: { days: -1, rep: -.15 } }] },
  // paperwork and scams
  { id: 'einscam', w: 3, need: s => !s.flags.ein && s.week < 14, who: ['male-d', 'Business Filing Center'], t: 'A very official letter offers to get your tax ID for “only $249.” It looks like it came from the government.', o: [
    { l: 'Pay the $249', r: 'You got your EIN, and a lesson. The IRS does this for free.', fx: { cash: -249, flag: 'ein', card: 'ein' } },
    { l: 'Toss it and use the IRS site', r: 'Ten minutes later you have an EIN. Cost: nothing.', fx: { flag: 'ein', card: 'ein', rep: 0 } }] },
  { id: 'domain', w: 1, need: s => s.flags.site, who: ['male-d', 'Domain Renewal Dept.'], t: 'An invoice says your web address expires tomorrow unless you send $180. You don’t recognize the company.', o: [
    { l: 'Pay it to be safe', r: 'It was junk mail dressed as a bill. Your real renewal was $20.', fx: { cash: -180 } },
    { l: 'Check your real account first', r: 'Your address is paid up until next year. Into the shredder it goes.', fx: {} }] },
  { id: 'claim', w: 3, need: s => s.done > 1, once: false, gap: 16, who: ['female-d', 'Mrs. Pruitt'], t: 'Something you did at the last job damaged the floor. She has photos. Many photos. The repair is $3,400.', o: [
    { l: 'Handle it', r: 'You report it and take responsibility.', fx: { insured: 3400, card: 'gl' } },
    { l: 'Say it was like that', r: 'She posts the photos. All of them. Then you pay anyway.', fx: { insured: 3400, rep: -.5, card: 'gl' } }] },
  { id: 'coi', w: 2, need: s => s.flags.gl, who: ['male-e', 'Mr. Finch, builder'], t: 'He likes your work and has jobs to hand out, but his office needs a certificate of insurance first.', o: [
    { l: 'Send it right over', r: 'Your agent emails it in five minutes. Two jobs follow.', fx: { sub: 2, card: 'sub' } },
    { l: 'I’ll get to it', r: 'Somebody else got to it.', fx: { card: 'sub' } }] },
  { id: 'inspector', w: 3, need: s => ['remodel', 'mold'].includes(s.career) && !s.flags.register && s.bigUnreg, who: ['male-c', 'State investigator'], t: 'You took on work that needs a state contractor license or registration, and somebody reported it. It smells like Rick’s cologne in here.', o: [
    { l: 'Own up and fix it', r: 'You lose two days and pay for the mess. Get set up at the State Office.', fx: { cash: -600, days: -2, card: 'register' } },
    { l: 'Claim it was two small jobs', r: 'Splitting a job to dodge the rule is in the rulebook too. It goes worse.', fx: { cash: -1200, days: -2, rep: -.3, card: 'register' } }] },
  { id: 'nofood', w: 5, need: s => s.career === 'food' && !s.flags.food && s.done > 0, once: false, gap: 5, who: ['female-e', 'Health inspector'], t: '“Lovely tacos. Where’s your license?”', o: [
    { l: 'I don’t have one yet', r: 'You’re closed for the week, and you throw out the food.', fx: { cash: -450, days: -4, card: 'food' } },
    { l: 'Offer her a free taco', r: 'That is not how this works. That is really not how this works.', fx: { cash: -650, days: -4, rep: -.3, card: 'food' } }] },
  { id: 'nocomp', w: 5, need: s => s.crew > 0 && !s.flags.comp, once: false, gap: 6, who: ['male-f', 'Your helper'], t: 'Your helper slips off a ladder. He’ll be fine, but he needs an X-ray, and you never bought workers’ comp.', o: [
    { l: 'Pay the bills', r: 'The medical bill and the penalty are both yours. Get covered at the insurance office.', fx: { cash: -2600, card: 'comp' } },
    { l: 'Ask him to keep it quiet', r: 'He doesn’t. The hospital asked how it happened.', fx: { cash: -3800, rep: -.4, card: 'comp' } }] },
  { id: 'comphurt', w: 1, need: s => s.crew > 0 && s.flags.comp, who: ['male-f', 'Your helper'], t: 'Your helper sprained a wrist on the job. Workers’ comp is in place.', o: [
    { l: 'File the claim today', r: 'His bills are covered. He’s back next week, with a cool brace.', fx: { days: -1, card: 'comp' } },
    { l: 'File it later', r: 'Late paperwork, cranky adjuster, and two lost days.', fx: { days: -2, card: 'comp' } }] },
  // customers
  { id: 'while', w: 3, need: s => s.done > 0, once: false, gap: 14, who: ['female-f', 'Pam'], t: '“While you’re here, could you just…” It isn’t just. It’s half a day of extra work.', o: [
    { l: 'Write up a change order: $260', r: 'She signs it without blinking. It turns out people expect to pay for work.', fx: { cash: 260, days: -1, card: 'change' } },
    { l: 'Sure, no charge', r: 'She loves you. Your day is gone. She has more ideas.', fx: { days: -1, rep: .1, card: 'change' } },
    { l: 'Politely say no', r: '“Okay!” That was easier than you expected.', fx: { card: 'change' } }] },
  { id: 'late', w: 4, need: s => s.owed > 300, once: false, gap: 9, who: ['male-b', 'Big Dale'], t: 'Dale’s payment is late. He says the check is in the mail. The mail says otherwise.', o: [
    { l: 'Call him, friendly and firm', r: 'He pays the same day. He’d honestly forgotten.', fx: { collect: 1, card: 'cashflow' } },
    { l: 'Wait and hope', odds: [[.5, 'It shows up two weeks later.', { slow: 2 }], [.5, 'Hope is not a payment plan. You’re still waiting.', { slow: 4 }]], fx: { card: 'cashflow' } }] },
  { id: 'nonpay', w: 2, need: s => s.done > 5 && ['remodel', 'mold', 'lawn'].includes(s.career), who: ['male-e', 'Gary'], t: 'Gary loves the finished work and will not pay the last $900. It’s been two months.', o: [
    { l: 'Send a letter about your lien rights', r: 'You’re still inside the 90 days, and Gary knows it. He pays.', fx: { cash: 900, card: 'lien' } },
    { l: 'Take him to small claims court', r: 'It costs you a day and a filing fee, but you win.', fx: { cash: 780, days: -1, card: 'lien' } },
    { l: 'Let it go', r: 'The deadline passes. So does your $900.', fx: { cash: 0, card: 'lien' } }] },
  { id: 'cancel', w: 2, need: s => s.done > 2 && s.career !== 'food', who: ['female-c', 'Joy'], t: 'Joy signed at her kitchen table yesterday. Today she wants to cancel and get her deposit back.', o: [
    { l: 'Refund it. She has three days', r: 'No hard feelings. She sends her sister your way.', fx: { lead: 1, rep: .08, card: 'cooling' } },
    { l: 'A deal’s a deal', r: 'It isn’t, for three business days. You refund it anyway, after an ugly review.', fx: { rep: -.35, card: 'cooling' } }] },
  { id: 'badreview', w: 3, need: s => s.done > 3, who: ['male-b', 'Kevin'], t: 'One star: “Work was fine, but they showed up late and didn’t call.” He writes it in four places.', o: [
    { l: 'Reply kindly and offer to make it right', r: 'He raises it to four stars. New customers read your reply, too.', fx: { rep: .12 } },
    { l: 'Reply with everything you’re feeling', r: 'It’s very well written. It’s also now the first thing anyone sees.', fx: { rep: -.4 } },
    { l: 'Ignore it', r: 'It sits at the top of your page, unanswered.', fx: { rep: -.12 } }] },
  { id: 'buyreviews', w: 2, need: s => s.week > 5, who: ['male-d', 'A guy named Trent'], t: '“Fifty 5-star reviews for $200. All real. Real-ish.”', o: [
    { l: 'Buy them', odds: [[.35, 'Your stars jump. You feel a bit sick.', { rep: .35 }], [.65, 'The site spots them, wipes your page and puts a warning on it.', { rep: -.8 }]], fx: { cash: -200, card: 'reviews' } },
    { l: 'Ask your real customers instead', r: 'Three say yes right away. It cost you nothing.', fx: { rep: .15, card: 'reviews' } }] },
  { id: 'friend', w: 2, need: s => s.week > 2, who: ['female-b', 'Your cousin Rosa'], t: '“Family discount, right?” She means free. She has always meant free.', o: [
    { l: 'Family price: 15% off', r: 'She grumbles, pays, and tells everyone she knows.', fx: { cash: 280, days: -1, lead: 1 } },
    { l: 'Do it for free', r: 'It takes a whole day. Now your uncle wants one.', fx: { days: -1, rep: .05 } },
    { l: 'I’m booked up', r: 'Thanksgiving will be interesting.', fx: {} }] },
  { id: 'rival', w: 2, need: s => s.lost > 1, who: ['female-a', 'Tasha'], t: 'She went with Lowest Bidder instead of you. Rick took the deposit, did half the job and vanished. Can you save it?', o: [
    { l: 'Yes, at your normal price', r: 'She pays it gladly and tells the whole street.', fx: { cash: 750, days: -1, rep: .25, card: 'rival' } },
    { l: 'Yes, but charge extra', r: 'She pays, and she remembers.', fx: { cash: 1050, days: -1, rep: -.1, card: 'rival' } },
    { l: 'Told you so', r: 'It felt great for about four seconds.', fx: { rep: -.1, card: 'rival' } }] },
  { id: 'rickoffer', w: 1, need: s => s.week > 18, who: ['male-d', 'Rick, Lowest Bidder LLC'], t: '“Let’s agree on prices, you and me. Nobody goes low. Everybody wins.”', o: [
    { l: 'Shake on it', odds: [[.5, 'Rick undercuts you the next morning. Of course he does.', { rep: -.1 }], [.5, 'Someone overhears. Fixing prices with a competitor is illegal, and the lawyer isn’t cheap.', { cash: -1500, rep: -.3 }]], fx: { card: 'rival' } },
    { l: 'No thanks, Rick', r: 'Agreeing on prices with a rival is illegal. You keep your customers and your sleep.', fx: { card: 'rival', rep: .05 } }] },
  // money
  { id: 'breakdown', w: 3, need: s => s.week > 4 && s.career !== 'web', once: false, gap: 18, who: ['worker', 'Your mechanic'], t: '“You hear that noise? That’s $740.”', o: [
    { l: 'Fix it now', r: 'Ouch. But you’re back on the road tomorrow.', fx: { cash: -740, days: -1 } },
    { l: 'Turn up the radio', odds: [[.35, 'The noise stops. You choose not to think about it.', {}], [.65, 'It quits on the freeway. The tow and the bigger repair cost $1,350.', { cash: -1350, days: -2 }]], fx: {} }] },
  { id: 'laptop', w: 2, need: s => s.career === 'web', who: ['worker', 'The repair shop'], t: 'Your laptop makes a sound like a tiny plane, then stops being a laptop.', o: [
    { l: 'Buy a new one: $900', r: 'Your backups save the day. You did have backups, right? You did.', fx: { cash: -900 } },
    { l: 'Repair it: $300', odds: [[.5, 'It lives!', {}], [.5, 'It lives for a week. You lose two days of work.', { days: -2, cash: -600 }]], fx: { cash: -300 } }] },
  { id: 'price', w: 2, need: s => ['remodel', 'lawn', 'food'].includes(s.career) && s.week > 6, who: ['male-e', 'Supply store'], t: 'Material prices just jumped. Your next few jobs will cost more to do.', o: [
    { l: 'Raise your prices to match', r: 'A couple of people grumble. Nobody faints.', fx: { card: 'margin' } },
    { l: 'Eat the difference', r: 'It comes straight out of your pocket.', fx: { cash: -420, card: 'margin' } }] },
  { id: 'tooltheft', w: 1, need: s => ['remodel', 'mold', 'lawn'].includes(s.career) && s.week > 8, who: ['male-c', 'Officer Bud'], t: 'Somebody broke into your truck overnight. $1,100 of tools are gone.', o: [
    { l: 'Replace them all', r: 'You also buy a very large lock.', fx: { cash: -1100 } },
    { l: 'Rent while you save up', r: 'It’s cheaper today and slower all week.', fx: { cash: -480, days: -1 } }] },
  { id: 'bigfish', w: 1, need: s => s.rep > 3.4 && s.week > 20, who: ['female-e', 'Dr. Lin'], t: 'She owns four buildings and wants you to look after all of them. She pays 45 days after each invoice.', o: [
    { l: 'Take it, with half up front', r: 'She respects the ask. $1,600 today, and more work is coming.', fx: { cash: 1600, days: -2, sub: 1, card: 'deposit' } },
    { l: 'Take it on her terms', r: 'It’s good money. Eventually.', fx: { days: -2, invoice: [3000, 6], card: 'cashflow' } },
    { l: 'Pass', r: 'You keep your cash flow simple.', fx: {} }] },
  { id: 'fake1099', w: 2, need: s => s.crew > 0, who: ['male-d', 'Rick, again'], t: '“You’re still doing payroll? Just call him a 1099. Saves a bundle.”', o: [
    { l: 'He’s an employee. Leave it', r: 'You set his hours and give him the tools. That’s an employee.', fx: { card: 'ten99' } },
    { l: 'Hmm, a bundle, you say', r: 'It works right up until the audit letter. Back taxes and penalties follow.', fx: { cash: -1900, card: 'ten99' } }] },
  // career-specific
  { id: 'wall', w: 3, need: has(['remodel']), who: ['worker', 'Behind the drywall'], t: 'You open the wall and find old wiring, a mystery pipe and a 1974 newspaper. Fixing it properly adds $600 of work.', o: [
    { l: 'Stop, show the customer, write a change order', r: 'They pay for the fix, and they trust you more than before.', fx: { cash: 340, days: -1, rep: .1, card: 'change' } },
    { l: 'Fix it and pay for it yourself', r: 'It’s honest work, and it’s free. For them.', fx: { cash: -260, days: -1, card: 'change' } },
    { l: 'Close it back up', odds: [[.4, 'Nobody ever finds out. You do think about it at night.', {}], [.6, 'It leaks within a month. You pay for all of it.', { insured: 2800, rep: -.6 }]], fx: {} }] },
  { id: 'lead', w: 3, need: has(['remodel', 'mold']), who: ['male-e', 'Mr. Finch'], t: 'His house was built in 1962. The job means sanding old paint.', o: [
    { l: 'Get lead-safe certified: $300', r: 'You’re covered for five years, and you can advertise it.', fx: { cash: -300, rep: .1, card: 'lead' } },
    { l: 'Pass on this one', r: 'It’s a safe choice until you’re certified.', fx: { card: 'lead' } },
    { l: 'Sand it anyway', odds: [[.5, 'Nobody says a word, but there are kids in that house.', { rep: -.1 }], [.5, 'A neighbor calls it in, and the settlement hurts.', { cash: -3500, rep: -.5 }]], fx: { card: 'lead' } }] },
  { id: 'moldfear', w: 3, need: has(['mold']), who: ['female-d', 'Mrs. Pruitt'], t: 'She’s sure it’s toxic black mold. You look closely. It’s dirt. She’d pay $1,800 to have it “removed.”', o: [
    { l: 'Tell her it’s dirt', r: 'She laughs, hugs you, and sends three neighbors.', fx: { rep: .3, lead: 3, card: 'mold' } },
    { l: 'Take the $1,800', odds: [[.4, 'Easy money. It doesn’t feel easy.', { cash: 1800, rep: -.1 }], [.6, 'Her nephew has it tested, and the local news loves the story.', { rep: -1 }]], fx: { card: 'mold' } }] },
  { id: 'moldback', w: 2, need: has(['mold']), who: ['male-a', 'Andre'], t: 'The mold came back. You cleaned it well, but nobody fixed the leak that caused it.', o: [
    { l: 'Point to your written report', r: 'Page two: “Fix the leak first.” He books you again, and a plumber too.', fx: { cash: 420, days: -1, card: 'contract' } },
    { l: 'Redo it for free', r: 'It’s kind of you. It’ll be back, because the leak is still there.', fx: { days: -1, rep: .05, card: 'contract' } }] },
  { id: 'key', w: 3, need: has(['clean']), who: ['female-b', 'Kelsey'], t: 'Kelsey says a bracelet went missing the day you cleaned.', o: [
    { l: 'Show your checklist and offer to help look', r: 'It’s under the couch. She’s mortified, and now she’s a weekly customer.', fx: { lead: 1, rep: .15 } },
    { l: 'Get offended', r: 'It was under the couch. She still tells people about how you acted.', fx: { rep: -.3 } }] },
  { id: 'noshow', w: 3, need: has(['clean']), who: ['male-f', 'Marco'], t: 'You drive across town. Nobody’s home, and there’s no key. Marco forgot.', o: [
    { l: 'Charge your $50 lockout fee', r: 'It’s in your terms, so he pays and never forgets again.', fx: { cash: 50, days: -1, card: 'contract' } },
    { l: 'Let it slide', r: 'He forgets next month too.', fx: { days: -1, card: 'contract' } }] },
  { id: 'spray', w: 3, need: has(['lawn']), who: ['female-f', 'Pam'], t: 'She’ll pay $350 if you spray her weeds while you’re there.', o: [
    { l: 'Get the license first: $300', r: 'It’s a new service you can sell all year. Pam goes first.', fx: { cash: 50, lead: 1, card: 'spray' } },
    { l: 'Just spray it', odds: [[.5, 'The weeds die, and nobody asks.', { cash: 350 }], [.5, 'So do the neighbor’s roses, and he asks everything.', { cash: -900, rep: -.4 }]], fx: { card: 'spray' } },
    { l: 'Pull them by hand', r: 'It’s slow, legal and oddly satisfying.', fx: { cash: 160, days: -1, card: 'spray' } }] },
  { id: 'sprinkler', w: 2, need: has(['lawn']), who: ['male-b', 'Big Dale'], t: 'You found his sprinkler line. With a shovel. There’s a fountain now.', o: [
    { l: 'Shut it off and fix it today', r: 'You’re soaked and forgiven. Next time you’ll call before you dig.', fx: { cash: -140, days: -1, rep: .05 } },
    { l: 'Say it was already broken', r: 'The fountain says otherwise.', fx: { cash: -140, rep: -.35 } }] },
  { id: 'propane', w: 3, need: has(['food']), who: ['female-a', 'Tasha'], t: 'The propane runs out with 30 people in line.', o: [
    { l: 'Sell cold sandwiches at a discount', r: 'It’s chaos, but tasty chaos. People post about it.', fx: { cash: 180, rep: .1 } },
    { l: 'Close up and refund everyone', r: 'You lose the day, and buy a spare tank on the way home.', fx: { cash: -260, days: -1 } }] },
  { id: 'spot', w: 2, need: has(['food']), who: ['male-c', 'Officer Bud'], t: '“You can’t park a food truck here. Got a permit for this spot?”', o: [
    { l: 'Move, and ask the city where you can park', r: 'You find a better corner, with shade.', fx: { days: -1, lead: 1, card: 'food' } },
    { l: 'Finish the rush first', r: 'The ticket costs more than lunch made.', fx: { cash: -320, card: 'food' } }] },
  { id: 'logo', w: 3, need: has(['web']), who: ['male-a', 'Andre'], t: '“Make the logo bigger.” This is revision eleven.', o: [
    { l: 'Point to the contract: three rounds included', r: 'Andre pays $240 for more rounds and picks version two.', fx: { cash: 240, days: -1, card: 'scope' } },
    { l: 'Make it bigger', r: 'Now it’s too big.', fx: { days: -2, card: 'scope' } }] },
  { id: 'exposure', w: 3, need: has(['web']), who: ['male-d', 'A “visionary” founder'], t: '“We can’t pay, but think of the exposure.”', o: [
    { l: 'My rent doesn’t take exposure', r: 'He finds a budget. Funny how that works.', fx: { cash: 380, days: -1, card: 'deposit' } },
    { l: 'Do it for exposure', r: 'It took two days. You were exposed to a cold.', fx: { days: -2, card: 'deposit' } }] },
  // good luck
  { id: 'news', w: 1, need: s => s.rep > 3.2, who: ['female-e', 'Channel 7'], t: 'The local news wants a small business for a feel-good story. Tomorrow. At 5 a.m.', o: [
    { l: 'Set the alarm', r: 'You blink a lot, but the phone rings all week.', fx: { lead: 3, rep: .1 } },
    { l: 'Sleep', r: 'They interview Rick. He cries on cue.', fx: {} }] },
  { id: 'fair', w: 2, need: s => s.week > 3, who: ['female-c', 'Joy, Chamber of Commerce'], t: 'There’s a neighborhood fair on Saturday. A booth is $90.', o: [
    { l: 'Get the booth', r: 'You hand out 200 cards and eat three corn dogs.', fx: { cash: -90, lead: 2 } },
    { l: 'Skip it', r: 'You sleep in. That’s worth something too.', fx: {} }] },
  { id: 'burnout', w: 2, need: s => s.week > 16, who: ['male-g', 'Mack'], t: '“When did you last take a day off?” You start counting. You run out of fingers.', o: [
    { l: 'Take two days off', r: 'You come back able to do math again.', fx: { days: -2, rep: .1 } },
    { l: 'Rest is for the weekend. What’s a weekend?', odds: [[.5, 'You push through.', {}], [.5, 'You send a quote to the wrong customer, with the wrong number.', { cash: -300, rep: -.1 }]], fx: {} }] },
];

// ---------- Mack's journey: one goal at a time ----------
export const GOALS = [
  { id: 'state', t: 'Set up your company', d: 'Drive to the State Office and choose how your business will exist.', at: 'state', ok: s => !!s.structure },
  { id: 'ein', t: 'Get a tax ID', d: 'You need an EIN to open a business bank account. It’s at the State Office computer.', at: 'state', ok: s => s.flags.ein },
  { id: 'bank', t: 'Open a business account', d: 'Keep business money away from your own. Head to the bank.', at: 'bank', ok: s => s.flags.bank },
  { id: 'gl', t: 'Get insured', d: 'One accident can end a new company. See the insurance office.', at: 'insure', ok: s => s.flags.gl },
  { id: 'permit', t: 'Get your permit', d: 'Your trade needs one. It’s at the State Office.', at: 'state', ok: s => s.reqs.every(r => s.flags[r]), skip: s => !s.reqs.length },
  { id: 'profile', t: 'Get found', d: 'Set up a free business profile at the ad shop so people can find you.', at: 'ads', ok: s => s.flags.profile },
  { id: 'meet', t: 'Meet someone new', d: 'Walk up to a person on the street and talk, or knock on a door. Any of them could be a customer.', at: null, ok: s => s.metAny },
  { id: 'visit', t: 'See a job before you price it', d: 'Open a call and go look. You have three evenings a week for this.', at: null, ok: s => s.cards.includes('visit') || s.done > 1 },
  { id: 'job1', t: 'Finish your first job', d: 'Tap a house with a phone over it, send a quote, then do the work.', at: null, ok: s => s.done >= 1 },
  { id: 'learn', t: 'Learn a new skill', d: 'Take a class at the trade school, or keep doing the work until you level up. Skills bring more calls and bigger jobs.', at: 'school', ok: s => Object.values(s.skills || {}).some(x => x >= 30) },
  { id: 'jar', t: 'Start a tax jar', d: 'Have the bank set aside part of every payment before the tax bill comes.', at: 'bank', ok: s => s.taxRate > 0 },
  { id: 'five', t: 'Finish five jobs', d: 'Every task you do teaches you something, and good work brings reviews.', at: null, ok: s => s.done >= 5 },
  { id: 'tax1', t: 'Get through your first tax bill', d: 'It’s due in mid-April, week 15.', at: null, ok: s => s.week > 15 },
  { id: 'rep', t: 'Reach 3.5 stars', d: 'Do careful work and be straight with people.', at: null, ok: s => s.rep >= 3.5 },
  { id: 'grow', t: 'Hire help or buy better tools', d: 'There are only five days in your week. Buy some more.', at: 'supply', ok: s => s.crew > 0 || s.flags.tools },
  { id: 'big', t: 'Land a job worth $2,500 or more', d: 'Bigger customers want good reviews and the right skills. Check your skills to see what’s next.', at: null, ok: s => s.best >= 2500 },
  { id: 'year', t: 'Make it to the end of the year', d: 'Stay out of the red until week 52.', at: null, ok: s => s.week > 52 },
];

export const PLACES = {
  hq: { n: 'Home and shop', icon: 'home' }, cafe: { n: 'Café', icon: 'cup' }, state: { n: 'State Office', icon: 'paper' }, bank: { n: 'Bank', icon: 'coin' },
  insure: { n: 'Insurance', icon: 'shield' }, ads: { n: 'Ad shop', icon: 'horn' }, supply: { n: 'Supply store', icon: 'tool' }, school: { n: 'Trade school', icon: 'cap' },
};
