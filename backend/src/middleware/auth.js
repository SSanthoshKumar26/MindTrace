const { User } = require('../models/User');
const { Session } = require('../models/Session');
const { verifyAccessToken } = require('../utils/tokens');
const { AppError } = require('../utils/AppError');

async function authenticate(req, _res, next) {
  try {
    const authorization = req.get('authorization');
    const token = req.cookies?.mt_access || (authorization?.startsWith('Bearer ') ? authorization.slice(7) : null);
    if (!token) throw new AppError(401, 'Authentication required.', 'AUTH_REQUIRED');
    const payload = verifyAccessToken(token);
    if (payload.typ !== 'access' || !payload.sub || !payload.sid) throw new AppError(401, 'Authentication required.', 'AUTH_INVALID');
    const [user, session] = await Promise.all([
      User.findById(payload.sub).select('+tokenVersion'),
      Session.findOne({ _id: payload.sid, userId: payload.sub, revokedAt: null }).select('_id'),
    ]);
    if (!user || !session || user.accountStatus !== 'active' || payload.ver !== user.tokenVersion) {
      throw new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
    }
    req.user = user;
    req.sessionId = session.id;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED'));
    }
    return next(error);
  }
}

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required.', 'AUTH_REQUIRED'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
    return next();
  };
}

module.exports = { authenticate, authorize };
