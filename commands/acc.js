const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const { storage } = require('../server/storage.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('acc')
    .setDescription('View your full account overview'),

  async execute(interaction, args = []) {
    const userId = interaction.user.id;
    const design = new UnifiedDesignSystem();

    try {
      let user = await storage.getUserByDiscordId(userId);
      if (!user) {
        user = await storage.createUser({
          discordId: userId,
          username: interaction.user.username,
          discriminator: interaction.user.discriminator,
          isVerified: false,
        });
      }

      // Ensure wallet exists
      let wallet = await storage.getWallet(user.id);
      if (!wallet) {
        wallet = await storage.createWallet({
          userId: user.id,
          phantomAddress: null,
          balance: '0',
          isLinked: false
        });
      }

      // Ensure banking account exists - CREATE AUTOMATICALLY
      let bank = await storage.getBankingAccount(user.id);
      if (!bank) {
        const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
        bank = await storage.createBankingAccount({
          userId: user.id,
          accountNumber,
          balance: '0',
          interestRate: '0.05',
          creditScore: 600
        });
      }

      const creditScore = await storage.getCreditScore(user.id);

      const totalWealth = parseFloat(wallet?.balance || 0) + parseFloat(bank?.balance || 0);
      const wealth = design.getWealthStatus(totalWealth);

      const embed = new EmbedBuilder()
        .setTitle(`${design.emojis.profile} ${interaction.user.username}'s Account`)
        .setColor(design.colors.primary)
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: `${design.emojis.wallet} Wallet`, value: `${design.formatNumber(wallet?.balance || 0)} VXM`, inline: true },
          { name: `${design.emojis.bank} Bank`, value: `${design.formatNumber(bank?.balance || 0)} VXM`, inline: true },
          { name: `💳 Credit Score`, value: `${creditScore || 450}`, inline: true },
          { name: `💼 Wealth Tier`, value: wealth.tier, inline: true },
          { name: `📊 Tier Progress`, value: wealth.progress, inline: true }
        )
        .setFooter({ text: `Vexium Account System • Tier: ${wealth.tier}` })
        .setTimestamp();

      await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
      console.error('Error in /acc:', error);
      await SafeInteractionHandler.safeReply(interaction, {
        content: '❌ Failed to load your account. Try again later.',
        flags: 64,
      });
    }
  }
};