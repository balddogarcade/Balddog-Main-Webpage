import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FriendsOnlinePanel } from "./friends-online-panel";

const meta: Meta<typeof FriendsOnlinePanel> = {
  title: "Arcade/FriendsOnlinePanel",
  component: FriendsOnlinePanel,
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof FriendsOnlinePanel>;

export const Empty: Story = {
  args: {
    followers: [],
    following: [],
    locale: "es",
  },
};

export const WithMutualFriends: Story = {
  args: {
    followers: [
      { user_id: "u1", username: "neo", avatar_seed: "neo" },
      { user_id: "u2", username: "trinity", avatar_seed: "trinity" },
    ],
    following: [
      { user_id: "u1", username: "neo", avatar_seed: "neo" },
      { user_id: "u2", username: "trinity", avatar_seed: "trinity" },
    ],
    locale: "en",
  },
};
