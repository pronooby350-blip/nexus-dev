# Switch on accounts, chat and AI

## Part 1: accounts and chat (free, no bank card)

1. Open https://console.firebase.google.com, sign in with Google and press **Create a project**. Name it `nexus-dev`. You can turn Google Analytics off.
2. Open **Authentication**, press **Get started**, choose **Email/Password**, switch on the first option and save.
3. Open **Firestore Database** and press **Create database**. Keep the standard edition, choose a place near you and **production mode**.
4. In Firestore, open the **Rules** tab. Delete what is there, paste everything from [firestore.rules](firestore.rules) and press **Publish**. Do not skip this: the rules protect your members.
5. Open **Project settings** (the gear), scroll to **Your apps**, press the web icon `</>`, name it and press **Register app**. Copy the `firebaseConfig` part.
6. Put `apiKey`, `authDomain`, `projectId` and `appId` in `source/src/data/backend.ts`, then run `npm run release` in `source`. These four values are not secret.
7. Sign up on the site with the username `sul` and your private owner code. Do this first.

The free plan allows 50,000 reads and 20,000 writes a day.

## Part 2: AI for all members (costs money per question)

1. Get an API key at https://platform.claude.com and set a monthly spending limit there.
2. At https://dash.cloudflare.com create a **Worker** and replace its code with [ai-worker.js](ai-worker.js).
3. In the worker's settings, add the secret `ANTHROPIC_API_KEY` and the variable `PROJECT` (your Firebase project ID).
4. Put the worker's address in `ai` in `source/src/data/backend.ts` and release again.

Only members can use it, 30 questions a day each. Never put the API key in this repository.

## Looking after the chat

Your account page has **Owner tools**: reports, delete and ban. Private chats between friends are visible to you only when someone reports a message. You are responsible for a place where young people talk, so check the reports often, and read Anthropic's rules for products used by minors before you switch on the AI:
https://support.claude.com/en/articles/9307344
