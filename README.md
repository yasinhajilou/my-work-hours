# My work hours

A clock in / clock out app for phones, kept as simple as possible.

- **Clock:** one big button, as many times a day as needed, with undo.
- **Calendar:** every day's hours. Tap a day to fix or add times.
- **Send hours:** a ready-made message by month, week, two weeks or any dates.

## Publish on Vercel

Import this repository in Vercel, choose **Other** as the framework, and leave the build settings empty. There is no build step.

## Put it on an iPhone

Open the site in Safari. It shows the steps for adding it to the Home Screen. Start clocking in from the new icon, because the icon and Safari keep separate hours.

## Run it on a computer

`npx serve .`

## Where hours are kept

Only in the browser on the phone, under the `localStorage` key `pend`. Changes to the app must keep that key and its format (`{id: {date, in, out, brk}}`), or saved hours will be lost. "Save a copy" under Send hours makes a backup file.

After changing the app, raise the version in `sw.js` (`hours-v3`) so phones pick it up.
