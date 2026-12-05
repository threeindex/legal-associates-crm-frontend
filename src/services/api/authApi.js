import { get, post } from './httpClient';

function buildPortalPayload({ portal, orgCode, ...rest }) {
  const p = portal === 'platform' ? 'platform' : 'org';
  return {
    portal: p,
    ...(p === 'org' && orgCode ? { orgCode: orgCode.trim().toUpperCase() } : {}),
    ...rest,
  };
}

export const authApi = {
  login({ portal = 'org', orgCode, email, password }) {
    return post('/auth/login', buildPortalPayload({ portal, orgCode, email, password }), { auth: false });
  },

  me() {
    return get('/auth/me');
  },

  logout() {
    return post('/auth/logout', {});
  },

  forgotPassword({ portal = 'org', orgCode, email }) {
    return post('/auth/forgot-password', buildPortalPayload({ portal, orgCode, email }), { auth: false });
  },

  verifyResetToken({ token, portal = 'org', orgCode }) {
    return get(
      '/auth/reset-password/verify',
      buildPortalPayload({ portal, orgCode, token }),
      { auth: false }
    );
  },

  resetPassword({ token, portal = 'org', orgCode, password, confirmPassword }) {
    return post(
      '/auth/reset-password',
      buildPortalPayload({ portal, orgCode, token, password, confirmPassword }),
      { auth: false }
    );
  },

  verifyInvite({ token, orgCode }) {
    return get(
      '/auth/invite/verify',
      { token, ...(orgCode ? { orgCode: orgCode.trim().toUpperCase() } : {}) },
      { auth: false }
    );
  },

  createPassword({ token, orgCode, password, confirmPassword }) {
    return post(
      '/auth/create-password',
      {
        token,
        ...(orgCode ? { orgCode: orgCode.trim().toUpperCase() } : {}),
        password,
        confirmPassword,
      },
      { auth: false }
    );
  },

  firstLoginPassword({ challengeToken, password, confirmPassword }) {
    return post(
      '/auth/first-login-password',
      { challengeToken, password, confirmPassword },
      { auth: false }
    );
  },
};
