import {
  definePlugin,
  ContentSaveRejectedError,
  type PluginDescriptor,
} from "emdash";
import type { BlockResponse } from "@emdash-cms/blocks/server";
import {
  id,
  defaultHost,
  source,
  modes,
  opens,
  sizes,
  aligns,
  shows,
  validationError,
  clean,
} from "./values.js";
export { id, element } from "./values.js";
const version = "1.0.0";
const hint =
  "Add your site's address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.";
const help = "Deadline timers need your shop's own Plandalf host.";
const text = (action_id: string, label: string, placeholder = "") => ({
  type: "text_input" as const,
  action_id,
  label,
  placeholder,
});
const select = (
  action_id: string,
  label: string,
  choices: Record<string, string>,
  initial_value = Object.keys(choices)[0],
) => ({
  type: "select" as const,
  action_id,
  label,
  initial_value,
  options: Object.entries(choices).map(([value, label]) => ({ value, label })),
});
const link = text("link", "Checkout link", "Paste a Checkout link or slug");
const mode = select("mode", "Mode. " + hint, {
  default: "Site default",
  ...modes,
});
const timer = text("timer", "Timer slug", help);
const portableTextBlocks = [
  {
    type: "plandalfBuy",
    label: "Buy button",
    description: "Open a Plandalf Checkout from a button.",
    icon: "link",
    fields: [
      link,
      text("label", "Button text", "Buy now"),
      select("frame", "Opens as", opens),
      select("size", "Checkout size", sizes),
      select("align", "Alignment", aligns),
      text("class", "CSS class"),
      timer,
      mode,
    ],
  },
  {
    type: "plandalfCheckout",
    label: "Checkout on the page",
    description: "Show a Plandalf Checkout inside the page.",
    fields: [link, mode],
  },
  {
    type: "plandalfTimer",
    label: "Deadline timer",
    description: "Show time remaining before a deadline.",
    fields: [timer, select("frame", "Shows as", shows)],
  },
];
const pages = [
  { path: "/settings", label: "Plandalf settings", icon: "settings" },
];
export function plandalf(): PluginDescriptor {
  return {
    id,
    version,
    displayName: "Plandalf",
    format: "native",
    entrypoint: "emdash-plugin-plandalf",
    componentsEntry: "emdash-plugin-plandalf/astro",
    adminPages: pages,
    portableTextBlocks,
  };
}
export function createPlugin() {
  return definePlugin({
    id,
    version,
    capabilities: ["content:write", "hooks.page-fragments:register"],
    admin: { pages, portableTextBlocks },
    routes: {
      admin: {
        permission: "plugins:manage",
        async handler(ctx): Promise<BlockResponse> {
          const input = ctx.input as {
            type?: string;
            action_id?: string;
            values?: Record<string, unknown>;
          } | null;
          let toast: BlockResponse["toast"];
          if (input?.type === "form_submit" && input.action_id === "save") {
            const v = input.values ?? {};
            const host = clean(v.host).toLowerCase();
            if (!source(host) || !(v.mode === "live" || v.mode === "test")) {
              toast = {
                type: "error",
                message:
                  "Use a shop host ending in .plandalf.dev and choose Live or Test.",
              };
            } else {
              await ctx.settings.set("shop", {
                host,
                mode: v.mode,
                every: v.every === true,
              });
              toast = { type: "success", message: "Plandalf settings saved." };
            }
          }
          const shop = await ctx.settings.get<{
            host: string;
            mode: string;
            every: boolean;
          }>("shop");
          return {
            toast,
            blocks: [
              { type: "header", text: "Plandalf" },
              {
                type: "form",
                block_id: "shop",
                fields: [
                  {
                    ...text("host", "Shop host. " + help),
                    initial_value: shop?.host ?? defaultHost,
                  },
                  select(
                    "mode",
                    "Default mode. " + hint,
                    modes,
                    shop?.mode ?? "live",
                  ),
                  {
                    type: "toggle",
                    action_id: "every",
                    label: "Load on every page",
                    initial_value: shop?.every ?? false,
                  },
                ],
                submit: { label: "Save", action_id: "save" },
              },
            ],
          };
        },
      },
    },
    hooks: {
      "plugin:activate": async (_, ctx) => {
        await ctx.settings.set("disabled", false);
      },
      "plugin:deactivate": async (_, ctx) => {
        await ctx.settings.set("disabled", true);
      },
      "content:beforeSave": async (event) => {
        const error = validationError(event.content);
        if (error) throw new ContentSaveRejectedError(error);
      },
      "page:fragments": async (event, ctx) => {
        const shop = await ctx.settings.get<{ host: string; every: boolean }>(
          "shop",
        );
        const src = source(shop?.host);
        if (
          !src ||
          shop?.every !== true ||
          event.page.path.startsWith("/_emdash")
        )
          return null;
        return [
          {
            kind: "external-script",
            placement: "body:end",
            src,
            async: true,
            key: "plandalf-sdk",
          },
        ];
      },
    },
  });
}
