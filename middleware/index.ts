const { expressjwt: jwt } = require('express-jwt');
const jwks = require('jwks-rsa');

const JWKS_URI = process.env.JWKS_URI;
const JWT_AUDIENCE = process.env.JWT_AUDIENCE;
const JWT_ISSUER = process.env.JWT_ISSUER;
const ENVIRONMENT = process.env.NODE_ENV;
const LOGOUT_TOKEN = process.env.LOGOUT_TOKEN;
const NODE_ENV = process.env.NODE_ENV;
const DISPLAYS_TOKEN = process.env.DISPLAYS_TOKEN;

module.exports = {
    checkJwt: (req, res, next) => {
        if (ENVIRONMENT === 'test') {
            // Skip JWT check in TEST environment
            return next();
        } else {
            // Use JWT check in other environments
            return jwt({
                secret: jwks.expressJwtSecret({
                    cache: true,
                    rateLimit: true,
                    jwksRequestsPerMinute: 5,
                    jwksUri: JWKS_URI
                }),
                audience: JWT_AUDIENCE,
                issuer: JWT_ISSUER,
                algorithms: ["RS256"]
            })(req, res, next);
        }
    },

    verifyLogoutToken: (req, res, next) => {
        const bearerHeader = req.headers['authorization'];
        if (bearerHeader !== undefined) {
            const bearer = bearerHeader.split(' ');
            const bearerToken = bearer[1];
            if (bearerToken === LOGOUT_TOKEN) {
                next();
            } else {
                res.sendStatus(403);
            }
        } else {
            res.sendStatus(403);
        }
    },

    verifyTokenExternal: (req, res, next) => {
        verifyTokenLogic(DISPLAYS_TOKEN, req, res, next);
    },
}

const verifyTokenLogic = (secret, req, res, next) => {
    if (NODE_ENV === 'test') {
        next();
    } else {
        const bearerHeader = req.headers['authorization'];
        if (bearerHeader !== undefined) {
            const bearer = bearerHeader.split(' ');
            const bearerToken = bearer[1];
            if (bearerToken === secret) {
                next();
            } else {
                res.sendStatus(403);
            }
        } else {
            res.sendStatus(403);
        }
    }
}