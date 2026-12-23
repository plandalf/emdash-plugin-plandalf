# Plandalf for EmDash

Insert a Buy button, Checkout on the page or Deadline timer in Portable Text. Sellers need a Plandalf account. Free for your first $2k in sales.

Setup guide with screenshots: https://plandalf.com/docs/websites/emdash

## Install

Tested on the Node Starter with EmDash 1.8.0, Astro 7.5.3, SQLite and Node 24.15.0. This native plugin runs in the site process. Review its code before installation.

~~~sh
npm install https://github.com/plandalf/emdash-plugin-plandalf/releases/download/v1.0.0/emdash-plugin-plandalf-1.0.0.tgz
~~~

Import the factory in astro.config.mjs and add it to the existing EmDash integration. Keep the existing database, storage and other plugins.

~~~js
import { plandalf } from "emdash-plugin-plandalf";

// Inside integrations
emdash({
  // Keep your site options here.
  plugins: [plandalf()],
})
~~~

Restart the server or rebuild and deploy. Your theme needs EmDash PortableText and, for sitewide loading, EmDashBodyEnd with the page context. Starter includes both.

## Use

1. Open Plandalf settings from the admin navigation. The default shop host is admin.plandalf.dev. Deadline timers need your shop's own Plandalf host. Enter a hostname without a path or protocol. Choose Live or Test and save.
2. In a Portable Text field use the slash menu. Choose Buy button to open a Checkout, Checkout on the page to embed it, or Deadline timer to show time remaining.
3. For either Checkout paste its HTTP or HTTPS link or enter a slug. The final path segment supplies the slug. For a Deadline timer enter its Timer slug. Slugs use letters, digits, underscores and hyphens. Check the destination before publishing. The plugin checks syntax locally and cannot check existence.
4. For a button set Button text, Opens as, Checkout size, Alignment and CSS class as needed. Leave Timer slug blank unless applying a timer. Use Shows as on a Deadline timer. Mode defaults to Site default.

Add your site's address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.

The browser loads /js/plandalf-sdk.js from Plandalf over HTTPS at the configured host once on pages with valid blocks. Load on every page is off by default. Enabling it includes plain pages. No API key or server requests to Plandalf. Review [content security policy requirements](https://plandalf.com/docs/help/troubleshooting#csp). Clear any external page cache after settings changes.

The plugin requests content:write to reject invalid blocks on save and hooks.page-fragments:register for sitewide loading. Settings require plugins:manage. To remove it, remove the blocks, delete the factory and import from the integration, uninstall emdash-plugin-plandalf and rebuild.

MIT. For development run npm install then npm test. Run npm run pack:release for the tarball.
