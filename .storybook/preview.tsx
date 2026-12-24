import type { Preview } from "@storybook/nextjs-vite";
import React from "react";
import { LocaleProvider } from "../src/components/i18n/locale-context";
import { es } from "../src/i18n/es";
import { en } from "../src/i18n/en";
import type { Locale } from "../src/i18n/config";
import "../src/app/globals.css";

const preview: Preview = {
  globalTypes: {
    locale: {
      name: "Idioma",
      description: "Idioma activo para los textos de los componentes",
      defaultValue: "es",
      toolbar: {
        icon: "globe",
        items: [
          { value: "es", title: "Español (ES)" },
          { value: "en", title: "English (EN)" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const locale = (context.globals.locale === "en" ? "en" : "es") as Locale;
      const dictionary = locale === "en" ? en : es;
      return (
        <LocaleProvider locale={locale} dictionary={dictionary}>
          <div className="bg-obsidian text-pure-white font-sans antialiased">
            <Story />
          </div>
        </LocaleProvider>
      );
    },
  ],
  parameters: {
    layout: "padded",
    nextjs: {
      appDirectory: true,
    },
    backgrounds: {
      default: "obsidian",
      values: [
        { name: "obsidian", value: "#050506" },
        { name: "carbon", value: "#101012" },
        { name: "pure-black", value: "#000000" },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
