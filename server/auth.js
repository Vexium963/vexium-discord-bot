const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const { db } = require('./storage');
const { users } = require('../shared/schema');
const { eq } = require('drizzle-orm');

passport.serializeUser((user, done) => {
    done(null, user.discord_id);
});

passport.deserializeUser(async (discordId, done) => {
    try {
        const [user] = await db.select().from(users).where(eq(users.discord_id, discordId)).limit(1);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

if (process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET) {
    const callbackURL = process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}/auth/discord/callback`
        : 'http://localhost:5000/auth/discord/callback';

    passport.use(new DiscordStrategy({
        clientID: process.env.DISCORD_CLIENT_ID,
        clientSecret: process.env.DISCORD_CLIENT_SECRET,
        callbackURL: callbackURL,
        scope: ['identify']
    },
    async (accessToken, refreshToken, profile, done) => {
        try {
            let [user] = await db.select().from(users).where(eq(users.discord_id, profile.id)).limit(1);
            
            if (!user) {
                [user] = await db.insert(users).values({
                    discord_id: profile.id,
                    username: profile.username,
                    discriminator: profile.discriminator || '0',
                    avatar: profile.avatar
                }).returning();
            } else {
                [user] = await db.update(users)
                    .set({
                        username: profile.username,
                        discriminator: profile.discriminator || '0',
                        avatar: profile.avatar
                    })
                    .where(eq(users.discord_id, profile.id))
                    .returning();
            }
            
            return done(null, user);
        } catch (error) {
            return done(error, null);
        }
    }));
}

function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ error: 'Not authenticated' });
}

module.exports = {
    passport,
    ensureAuthenticated
};
