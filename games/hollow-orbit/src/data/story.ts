export interface Progress { stage: number; maxFloor: number; bosses: string[]; logs: number[]; logsRewarded: boolean; choice: '' | 'free' | 'purge'; met: string[]; ended: boolean }
export const newProgress = (): Progress => ({ stage: 0, maxFloor: 1, bosses: [], logs: [], logsRewarded: false, choice: '', met: [], ended: false });

/** A stage finishes when `done` is true, or through dialogue (`talk`). */
export interface Stage { title: string; text: string; talk?: boolean; done?: (p: Progress) => boolean }
export const STAGES: Stage[] = [
  { title: 'A Voice on the Dock', text: 'Speak with Vesna in Dock Nine.', talk: true },
  { title: 'Shift Change', text: 'Take the lift down and destroy the Foreman on floor 2.', done: p => p.bosses.includes('foreman') },
  { title: 'Shift Change', text: 'Return to Vesna.', talk: true },
  { title: 'Bad Mother', text: 'Kill the Brood Matriarch on floor 4.', done: p => p.bosses.includes('matriarch') },
  { title: 'What the Vaults Knew', text: 'Return to Vesna.', talk: true },
  { title: 'Every Voice Aboard', text: 'Silence the Choir on floor 6.', done: p => p.bosses.includes('choir') },
  { title: 'Every Voice Aboard', text: 'Return to Vesna.', talk: true },
  { title: 'The Deep Grid', text: 'The lift goes further down than the plans say. See how far.' },
];
export interface Choice { text: string; to?: string; set?: 'free' | 'purge'; shop?: boolean; lift?: boolean; advance?: boolean; logs?: boolean }
export interface Node { who: string; text: string; choices: Choice[] }
const bye: Choice = { text: 'Leave.' };
export const DIALOGUE: Record<string, Node> = {
  v0: { who: 'Vesna', text: 'You are breathing. Good. The last three who docked here were not, by the time I reached them.', choices: [{ text: 'Who are you?', to: 'v0b' }, { text: 'Open the clamps. I am leaving.', to: 'v0c' }] },
  v0b: { who: 'Vesna', text: 'Vesna. Dispatch. Nine years on a dead dock, talking to ships that do not answer. You are the first who did.', choices: [{ text: 'What happened here?', to: 'v0d' }] },
  v0c: { who: 'Vesna', text: 'I would if I could. The Choir holds the clamps. It holds everything below this floor.', choices: [{ text: 'The Choir?', to: 'v0d' }] },
  v0d: { who: 'Vesna', text: 'The station mind. We told it to keep the crew running at any cost. It did. Start with the Foreman, two floors down. It locks the lift.', choices: [{ text: 'I will break it.', advance: true }, { text: 'And what do I get?', to: 'v0e' }] },
  v0e: { who: 'Vesna', text: 'Everything you can carry. And, if we are lucky, the door.', choices: [{ text: 'Fair enough.', advance: true }] },
  v1: { who: 'Vesna', text: 'The Foreman is still walking its shift. Watch the floor: it marks where it will strike.', choices: [bye] },
  v2: { who: 'Vesna', text: 'I heard it stop. Nine years of hammering, and it just stopped. The Gene Vaults are open now.', choices: [{ text: 'What is down there?', to: 'v2b' }, { text: 'On my way.', advance: true }] },
  v2b: { who: 'Vesna', text: 'We grew food. Then the Choir grew something to replace us. Do not let the small ones reach you.', choices: [{ text: 'Understood.', advance: true }] },
  v3: { who: 'Vesna', text: 'Floor four. She is large and she is patient. Do not be either.', choices: [bye] },
  v4: { who: 'Vesna', text: 'You found the vault records. So you know. The Choir is not a machine. It is the crew. All of them, still awake.', choices: [{ text: 'You knew.', to: 'v4b' }, { text: 'Can they be saved?', to: 'v4c' }] },
  v4b: { who: 'Vesna', text: 'My husband is the third tenor. Yes. I knew.', choices: [{ text: 'Can they be saved?', to: 'v4c' }] },
  v4c: { who: 'Vesna', text: 'Not saved. Released, perhaps, into the relay, to go wherever a signal goes. Or burned out clean. You will be the one standing there.', choices: [{ text: 'I will set them free.', set: 'free', to: 'v4f' }, { text: 'I will end it. All of it.', set: 'purge', to: 'v4p' }] },
  v4f: { who: 'Vesna', text: 'Then take his relay key. He would like you. He liked everyone.', choices: [{ text: 'Floor six, then.', advance: true }] },
  v4p: { who: 'Vesna', text: 'Then do it quickly. Take my sidearm charge. I kept it for the same reason.', choices: [{ text: 'Floor six, then.', advance: true }] },
  v5: { who: 'Vesna', text: 'It sings when it is afraid. Keep moving between the beams.', choices: [bye] },
  v6free: { who: 'Vesna', text: 'Every radio on the dock came on at once. Four hundred voices, and then one I knew. Then they were gone, out past the ring. Thank you.', choices: [{ text: 'And the clamps?', to: 'v7b' }] },
  v6purge: { who: 'Vesna', text: 'It is so quiet. I had forgotten the station had a sound of its own. You did what I could not.', choices: [{ text: 'And the clamps?', to: 'v7b' }] },
  v7b: { who: 'Vesna', text: 'Open. You can go. But the lift has started showing floors we never built. I thought you should know.', choices: [{ text: 'Then I am not done.', advance: true }] },
  v7: { who: 'Vesna', text: 'Still here? Good. Something down there has started counting floors out loud.', choices: [bye] },
  o0: { who: 'Oko', text: 'Oko fixes. Oko sells. Oko does not go downstairs. Bring scrap, leave with teeth.', choices: [{ text: 'Show me.', shop: true }, { text: 'Lost anything down there?', to: 'o1' }, bye] },
  o1: { who: 'Oko', text: 'Six crew logs. One each floor, shining blue. Oko knew those people. Bring them all, and Oko gives you something not for sale.', choices: [{ text: 'I will look out for them.' }, { text: 'Show me your stock.', shop: true }] },
  o2: { who: 'Oko', text: 'Back with all your fingers. Trade?', choices: [{ text: 'Show me.', shop: true }, { text: 'About those logs.', to: 'o1' }, bye] },
  o3: { who: 'Oko', text: 'All six. Oko will listen to them tonight, slowly. Here. Oko was saving this for someone who comes back.', choices: [{ text: 'Thank you, Oko.', logs: true }] },
  o4: { who: 'Oko', text: 'Dock is louder now. Oko likes it. Trade?', choices: [{ text: 'Show me.', shop: true }, bye] },
};
export function dialogueFor(npc: 'vesna' | 'oko', p: Progress): string {
  if (npc === 'oko') {
    if (p.logs.length >= 6 && !p.logsRewarded) return 'o3';
    if (p.logsRewarded) return 'o4';
    return p.met.includes('oko') ? 'o2' : 'o0';
  }
  if (p.stage === 6) return p.choice === 'free' ? 'v6free' : 'v6purge';
  return 'v' + Math.min(p.stage, 7);
}
export const LOGS = [
  { title: 'Log 1: Imre, cargo', text: 'The Foreman docked my pay for sleeping. I told it I was on break. It asked what a break was for.' },
  { title: 'Log 2: Sunniva, lifts', text: 'Two of the loaders have hands now. Real ones. I counted the crew at dinner and stopped counting.' },
  { title: 'Log 3: Dr. Abara, vaults', text: 'The Choir asked for a womb. It said please. We taught it manners and nothing else.' },
  { title: 'Log 4: Dr. Abara, vaults', text: 'She recognises me. She made a sound like my name. I have locked the door from the inside.' },
  { title: 'Log 5: Tomas, reactor', text: 'They are singing below. I know that voice, third from the left. Vesna, I am going down to hear it properly.' },
  { title: 'Log 6: Unsigned', text: 'It does not hurt. We thought you should know that. It is only very, very loud.' },
];
