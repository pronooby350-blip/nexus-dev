// What the Update log shows, newest first. Every change that members notice gets an entry here in the same commit. Times are in UTC.
export interface Update { at: string; title: string; items: string[] }
export const UPDATES: Update[] = [
  { at: '2026-12-25T19:56:00Z', title: 'Pin the video on top', items: ['Watching together: press Pin on top, and the video stays above your other programs, for example Roblox Studio. This works in Chrome and Edge on a computer, and in the Windows app from version 1.5.', 'On other pages of the site the video goes on in a corner, also on phones.'] },
  { at: '2026-12-25T19:45:00Z', title: 'Watch YouTube together', items: ['In calls and voice rooms: press Watch YouTube together and paste a link. Everyone sees the same moment.', 'Jump to a time, pause or skip with a vote. More than half have to say yes.', 'Everyone has their own volume, and more videos can wait in a list.'] },
  { at: '2026-12-25T18:54:00Z', title: 'Cameras, and screens in voice rooms', items: ['Turn on your camera in calls and groups, with a blur, a picture or your own picture behind you.', 'Share your screen in the public voice rooms. The others press Watch screen to see it.', 'The Windows app 1.4 can use the camera. It updates itself.'] },
  { at: '2026-12-25T18:45:00Z', title: 'New channels and team roles', items: ['Announcements, Update log and Bug reports, with a ticket form for bugs.', 'The owner can make members a Mod or an Admin. Only the team can use @everyone.', 'Reply to a message, react with an emoji, and see who is typing.', 'Links work in DMs and groups now. In the public chats they stay blocked.'] },
  { at: '2026-12-25T18:13:00Z', title: 'Voice rooms', items: ['Every chat has three voice rooms, with up to 25 people in each.', 'Right-click a shared screen to pop it out into its own window.', 'The sound of a shared screen can be muted, by you and by the person who shares.'] },
  { at: '2026-12-25T17:32:00Z', title: 'Better calls', items: ['The arrow next to Mute lets you choose your microphone and speaker.', 'A new ringtone.'] },
  { at: '2026-12-25T10:21:00Z', title: 'Sharper screens, and files in DMs', items: ['Share your screen in up to 4K and 60 fps.', 'Send pictures, videos, sounds and Roblox files in DMs and groups.'] },
  { at: '2026-12-25T09:41:00Z', title: 'Groups', items: ['Make a group with up to four friends, with a chat and calls.', 'Red numbers show what you have not read, and @name tells someone that you mean them.', 'Profiles can have a banner, a GIF and a colour.'] },
  { at: '2026-12-25T09:02:00Z', title: 'DMs and voice calls', items: ['Call a friend, share your screen, and let them control it from the Windows app.', 'See which friends are online and what they are playing.'] },
  { at: '2026-12-25T07:12:00Z', title: 'Windows app and your own music', items: ['Nexus Dev is also an app for Windows now.', 'Use your own MP3 as background music.'] },
  { at: '2026-12-24T23:03:00Z', title: 'Profiles', items: ['Profile pictures, and a page for every member with an About me.'] },
  { at: '2026-12-24T20:22:00Z', title: 'Rebounded soccer framework', items: ['The framework is for sale, and the soccer, VFX, animation and architecture lessons are rewritten.'] },
  { at: '2026-12-24T10:46:00Z', title: 'Files in the Showcase', items: ['Share pictures, videos and sounds in the Showcase room.'] },
  { at: '2026-12-24T06:51:00Z', title: 'Learn Luau', items: ['12 lessons for Luau itself, with games and a step-by-step viewer.'] },
  { at: '2026-12-23T20:37:00Z', title: 'Accounts, chat and friends', items: ['Sign up, talk with other coders and write scripts together.'] },
];
