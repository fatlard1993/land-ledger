# On your phone, in the field

Open the app on a phone and it fits itself to the screen. With the phone on the farm's network it needs nothing more: open the address of the computer it runs on, as [Installing](install.md#open-it-on-another-device) shows.

![Three phone screens: Quick Log with North Circle already picked, a herbicide record being filled in, and the To Do page with its plus button](phones.png)

## Quick Log

The green **+** in the corner is for the moment you climb down from the cab.

1. Press it. The phone's location picks the field or building you are standing in.
2. Choose **Field event**, **Application** or **Quick note**.
3. Fill in what you know, and press **Log it**.

It is dated today. If it picked the wrong field, choose the right one from the list. Details can wait: open the record later and add them.

## Set up HTTPS

Phones only let a page use your location, or work without signal, when it is served over HTTPS. The app can make its own certificate. On the computer it runs on:

```bash
cd ~/.land-ledger
bun run cert
bun run service:reload
```

This needs `openssl`, which most Macs and Linux machines have. From then on the address starts with `https://`, such as `https://192.168.1.20:7450`.

The phone will warn you, because your farm's computer isn't an authority it knows. You can go on past the warning. For offline use, install the certificate on the phone and trust it: the file is `.landLedger-cert.pem` in your home folder on the computer. Send that one, and never the file ending in `-key.pem`.

The certificate is made for the addresses the computer has that day. If its address changes, delete both `.pem` files and run the same commands again. Better, have your router always give that computer the same address.

## Without signal

With HTTPS working, open the app once while you are connected, and add it to your home screen from the browser's menu. After that it opens without a connection and shows what it last loaded.

What you log out there waits on the phone, and is sent when the computer can be reached again. A bar at the top tells you what is waiting. If someone changed the same record meanwhile, you are asked which to keep. Don't clear the browser's data before it has caught up.

Map pictures come from the internet, so expect bare ground where there is no signal.
