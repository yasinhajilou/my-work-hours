# My work hours

A clock in / clock out app for phones, kept as simple as possible.

- **Clock:** one big button, as many times a day as needed, with undo.
- **Calendar:** every day's hours. Tap a day to fix or add times.
- **Send hours:** a ready-made message by month, week, two weeks or any dates.

## Publish on Vercel

Import this repository in Vercel, choose **Other** as the framework, and leave the build settings empty. There is no build step.

## Put it on an iPhone

Open the site in Safari. It shows the steps for adding it to the Home Screen. Start clocking in from the new icon, because the icon and Safari keep separate hours.

## Online saving and the iPhone widget (optional)

Without this the app works fully, and hours stay only on the phone.

1. In the Vercel project, open **Storage**, add **Upstash for Redis** from the Marketplace, pick the free plan and connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. Under **Settings > Environment Variables**, add `HOURS_CODE`: a secret code of at least 10 characters that is hard to guess. Never put it in this repository.
3. Redeploy, so the new settings are used.
4. On the phone, open the app from its Home Screen icon, go to **Send hours > Widget and online saving** and enter the code.
5. Follow the steps shown there. They create a shortcut in Apple's Shortcuts app and put it on the Home Screen as a widget.

Anyone with the code can read and change the hours. The widget link can only clock in and out. Changing `HOURS_CODE` cancels both. Upstash deletes free databases after about 30 days without use, for example over the summer, and sends warning emails first. Opening the app counts as use. If the database is ever deleted, connect a new one and redeploy: the phone keeps its own copy and sends everything again.

## Run it on a computer

`npx vercel dev`, or `npx serve .` without online saving.

## Where hours are kept

In the browser on the phone, in `localStorage`: `pend` holds changes not yet sent online (everything, if online saving is off) and `srv` holds the phone's copy of what is online. Keep both keys and their format (`{id: {date, in, out, brk}}`), or saved hours will be lost. Online, the same entries are in the Redis hash `shifts`.

After changing the app, raise the version in `sw.js` (`hours-v4`) so phones pick it up.
