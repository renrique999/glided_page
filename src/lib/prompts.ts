export const DAILY_PROMPTS = [
  "What made today meaningful?",
  "What made you smile today?",
  "What challenged you?",
  "What are you grateful for?",
  "Who did you think of most today?",
  "What did you notice that no one else did?",
  "What small thing gave you comfort?",
  "What surprised you today?",
  "What did today teach you?",
  "What sound is playing in the background of this day?",
  "What is one word for today?",
  "What did you almost forget to remember?",
  "What did you do for someone else?",
  "What did someone do for you?",
  "What felt like home today?",
  "Where did your mind wander?",
  "What tasted best today?",
  "What would you tell your morning self?",
  "What is a color from today?",
  "What are you carrying into tomorrow?",
  "What did you let go of?",
  "What are you still thinking about?",
  "What made you laugh?",
  "What did the light look like today?",
  "What did you wish for?",
  "What felt slower than usual?",
  "What felt faster than usual?",
  "What is a smell you want to remember?",
  "What did you almost say but didn't?",
  "What did you say that you're glad you did?",
  "What kindness did you witness?",
  "What surprised you about yourself?",
  "What made today feel like today?",
  "What did you build, mend, or begin?",
  "What is a small victory from today?",
  "What is a soft failure worth remembering?",
  "What is worth doing again tomorrow?",
  "What word are you avoiding?",
  "What did the sky ask of you?",
  "What is one thing you don't want to forget?",
];

/** deterministic prompt for a YYYY-MM-DD date so both partners see the same one */
export function promptForDate(dateKey: string): string {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return DAILY_PROMPTS[Math.abs(h) % DAILY_PROMPTS.length];
}
