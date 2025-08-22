// Constants for the Vexium Discord Bot
const COLORS = {
    VEX_BLUE: '#4f46e5',
    PRIMARY: '#5865f2',
    SUCCESS: '#57f287',
    WARNING: '#fee75c',
    ERROR: '#ed4245',
    PURPLE: '#9945ff'
};

const EMOJIS = {
    VEX: '<a:GD_SecretCoinSpin:1394060531148783717>',
    MONEY: '<:Cash:1394050019983622145>',
    BANK: '<:icon_bank:1394050576496590858>',
    SOARING: '<a:MoneySoaring:1394050325786394664>',
    SPARKLE: '<a:SparkleStars:1394051209580773396>',
    CROWN: '<:Crown:1394059808969199616>',
    DIAMOND: '<a:diamond:1394056358420283392>',
    FIRE: '<a:red_fire:1394057602681536714>',
    STOCKS: '<:StocksPepe:1394050719648321597>'
};

const ECONOMY_CONSTANTS = {
    MAX_BANK_BALANCE: 10000000,
    DAILY_REWARD_BASE: 500,
    WORK_COOLDOWN: 3600000, // 1 hour in ms
    MAX_DAILY_STREAK: 50
};

module.exports = {
    COLORS,
    EMOJIS,
    ECONOMY_CONSTANTS
};