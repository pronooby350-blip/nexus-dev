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

### Links by email

Sign up, forgot password and delete account send an email with a link. Firebase sends it for free. Do these two things once:

1. In Firebase, open **Authentication**, **Settings**, **Authorized domains** and add `pronooby350-blip.github.io`. Without it, the emails have no button back to the site, and deleting an account does not work.

   Optional: in **Templates**, **Customize action URL** can open the site itself instead of the page of Firebase (`source/src/pages/Action.tsx`). Google refuses this for many projects.
2. Publish `firestore.rules` again. They refuse new members whose email is not confirmed.

## Part 2: AI for all members (free, no bank card)

Do part 1 first: the AI answers only signed-in members.

1. Sign up at https://dash.cloudflare.com and stay on the **Free** plan.
2. Open **Workers & Pages**, create a **Worker** and deploy it. Press **Edit code**, replace everything with [ai-worker.js](ai-worker.js) and deploy again.
3. In the worker, open **Bindings**, add **Workers AI** and name it `AI`.
4. In **Settings**, under **Variables and Secrets**, add the variable `PROJECT` with your Firebase project ID.
5. Put the worker's address in `ai` in `source/src/data/backend.ts` and release again.

On a phone, pasting the code can fail. Then open the worker's **Settings**, find **Build** and connect this GitHub repository instead. Cloudflare reads `wrangler.jsonc` and does steps 2 to 4 itself. The `name` in that file must be the name of your worker.

Cloudflare gives 10,000 free "neurons" a day for the whole site, very roughly 100 questions. Each member gets 10 a day. When the free amount is used up, the AI pauses until 00:00 UTC. On the Free plan you are not charged.

The free model (Google's Gemma 4) reads screenshots, but it makes more mistakes than a paid one.

### Better answers, but paid

Get a key at https://platform.claude.com, set a monthly spending limit there, and add it to the worker as the secret `ANTHROPIC_API_KEY`. Claude then answers instead, 30 questions a day for each member. Remove the secret to go back to the free model. Never put the key in this repository.

## Part 3: Files in the Showcase room (free, no bank card)

Members can attach pictures, videos and sounds in Showcase, up to 4 in a message and 50 MB each. The same worker keeps them in Cloudflare Durable Objects. This works only when Cloudflare builds the worker from this repository, because `wrangler.jsonc` creates the storage. There is nothing to click.

- Each member can share 30 files and 200 MB a day. The worker keeps at most about 3.5 GB of the 5 GB that the Free plan allows, and deletes the oldest files when it is full.
- Deleting a message deletes its files. Deleting an account deletes all files of that member.
- Anyone who has the exact link of a file can open it. The links are long and random, and only members see them.

## Looking after the chat

Press the dots on a message to **Rename** a member or remove a profile picture. The worker keeps new names and pictures; the database still holds the old name, but the site never shows it. Rude usernames are refused at sign-up (`source/src/lib/names.ts`), and one that gets past it shows as `Player` and a number.

Your account page has **Owner tools**: reports, delete and ban. Private chats between friends are visible to you only when someone reports a message. You are responsible for a place where young people talk, so check the reports often, and read the AI company's rules before you switch on the AI:

- Free model: https://ai.google.dev/gemma/docs/gemma_4_license
- Claude, for products used by minors: https://support.claude.com/en/articles/9307344
