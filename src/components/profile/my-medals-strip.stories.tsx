import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MyMedalsStrip } from "./my-medals-strip";

const meta: Meta<typeof MyMedalsStrip> = {
  title: "Arcade/MyMedalsStrip",
  component: MyMedalsStrip,
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof MyMedalsStrip>;

export const Populated: Story = {
  args: {
    username: "cjbaezilla",
    locale: "es",
    medals: [
      { id: "gotw_gold", label: "GOTW Oro ×2", tone: "amber" },
      { id: "bounty_hunter", label: "Bounties ×3", tone: "magenta" },
      { id: "clan", label: "[BDOG]", tone: "cyan" },
    ],
  },
};

export const Empty: Story = {
  args: {
    username: "new_player",
    locale: "en",
    medals: [],
  },
};
