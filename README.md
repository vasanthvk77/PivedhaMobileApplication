# PiVedha mobile app

The student app for PiVedha, built with plain React Native (no Expo) for Android and iOS. It uses the same backend as the website.

## Run it on Android

You need Node 22.11 or newer, JDK 17 and the Android SDK.

1. Start the backend (`Pivedha.Api`, port 8083).
2. Install packages: `npm install`
3. Tell the build where the Android SDK is: set `ANDROID_HOME`, or put `sdk.dir=...` in `android/local.properties`.
4. Start the bundler: `npm start`
5. In a second terminal, with an emulator running or a phone connected by USB: `npm run android`

**Connect the app to your backend:** run `adb reverse tcp:8083 tcp:8083`. Run it again each time you reconnect the phone or restart the emulator. Use the `adb` in the Android SDK's `platform-tools` folder.

**Phone without USB:** set `DEV_HOST` in `src/config.ts` to your PC's Wi-Fi address, such as `192.168.1.20`.

**iOS:** needs a Mac. Run `bundle install`, then `cd ios && bundle exec pod install`, then `npm run ios`.

## Run it in a browser

Start the backend, then run `npm run web`. It opens http://localhost:3002, so the website (3001) and admin panel (3000) can stay open. Google sign-in needs `http://localhost:3002` under Authorised JavaScript origins of the web client. Browser versions of the phone-only parts are in `web/shims`.

## Which server it talks to

| Build | Server |
| --- | --- |
| Debug | Your PC, port 8083 |
| Release | `https://api.pivedha.com` |

Both are set in `src/config.ts`.

## Google sign-in

Google only accepts the app after it is registered. In Google Cloud Console, open the project that holds the website's client (`573348385981`), then go to **APIs & Services > Credentials > Create credentials > OAuth client ID > Android**:

- Package name: `com.pivedha.app`
- SHA-1 for debug builds: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`

Add a second Android client for your release key, and one for the Play Store signing key. Nothing needs copying into the code. If the OAuth consent screen is in testing mode, add your Google account as a test user.

iOS is not set up yet. It needs an iOS client ID, passed as `iosClientId` in `src/lib/google.ts`, and its reversed ID as a URL scheme in `Info.plist`.

## Code layout

| Folder | What is in it |
| --- | --- |
| `src/screens` | One file per screen |
| `src/components` | Shared buttons, cards, sheets and book covers |
| `src/navigation` | Tabs and screen routes |
| `src/lib` | Server calls, dates, formulas, payments, saved tests |
| `src/store` | Sign-in, notifications, short messages |
| `src/theme.ts` | Colours, fonts and spacing |

## Checks

```
npm test
npx tsc --noEmit
npx eslint src App.tsx --quiet
```

## Before publishing

- Create your own signing key. Release builds still use the debug key (`android/app/build.gradle`), which Google Play rejects.
- Check the store rules on selling digital content. Plans and AI credits are paid through Razorpay, and the stores may require their own billing.
