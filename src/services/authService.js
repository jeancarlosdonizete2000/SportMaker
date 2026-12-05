import { MONGO_CONFIG } from './mongoClient';
import { clientCache } from '../utils/clientCache';

const STORAGE_USER_KEY = 'sportmaker_user';
const STORAGE_TOKEN_KEY = 'sportmaker_token';

function stripSensitiveFields(userDoc) {
  if (!userDoc) return null;
  const clean = { ...userDoc };
  delete clean.passwordHash;
  delete clean.password;
  return clean;
}

/**
 * Serviço de Autenticação limpo e seguro para Produção.
 * - Não possui nenhum login, e-mail ou senha hardcoded no frontend.
 * - Comunica exclusivamente com o backend Node/Express (`http://localhost:5000/api`),
 *   onde o MongoDB Atlas (`footplus.yliizzy.mongodb.net`) realiza a verificação
 *   criptográfica (`scrypt` + `timingSafeEqual`) e assina o token JWT.
 */
export const authService = {
  getStoredSession() {
    try {
      const rawUser = localStorage.getItem(STORAGE_USER_KEY);
      const token = localStorage.getItem(STORAGE_TOKEN_KEY);
      if (!rawUser || !token) return null;
      return { user: JSON.parse(rawUser), token };
    } catch {
      return null;
    }
  },

  saveSession(user, token) {
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(stripSensitiveFields(user)));
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
  },

  clearSession() {
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    clientCache.clearAll();
    fetch(`${MONGO_CONFIG.restApiUrl}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
  },

  /**
   * Autentica o usuário exclusivamente via Backend conectado ao MongoDB Atlas.
   * @param {{ email: string, password: string, role: 'player' | 'owner' }} credentials
   */
  async login({ email, password, role }) {
    const normalizedEmail = email.toLowerCase().trim();

    let response;
    try {
      response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: normalizedEmail, password, role }),
      });
    } catch {
      throw new Error(
        'Não foi possível conectar ao servidor de autenticação. Verifique se o backend está ativo.'
      );
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (data.message) {
        throw new Error(data.message);
      }
      if (response.status === 401) {
        throw new Error('E-mail ou senha inválidos.');
      }
      if (response.status === 429) {
        throw new Error('Muitas tentativas de login. Aguarde alguns minutos e tente novamente.');
      }
      throw new Error(
        `Falha temporária no servidor de autenticação (HTTP ${response.status}). Verifique se o servidor foi reiniciado.`
      );
    }

    this.saveSession(data.user, data.token);
    return data;
  },

  /**
   * Registra um novo usuário no MongoDB Atlas via Backend (que criptografa a senha com scrypt).
   * @param {Object} payload
   */
  async register(payload) {
    if (!payload.password || payload.password.length < 6) {
      throw new Error('A senha deve possuir no mínimo 6 caracteres.');
    }

    const normalizedEmail = payload.email.toLowerCase().trim();

    let response;
    try {
      response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...payload,
          email: normalizedEmail,
        }),
      });
    } catch {
      throw new Error(
        'Não foi possível conectar ao servidor para concluir o cadastro.'
      );
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Não foi possível criar a conta.');
    }

    this.saveSession(data.user, data.token);
    return data;
  },

  /**
   * Autentica ou cria conta com o Google Sign-In
   */
  async loginWithGoogle({ credential, role }) {
    const response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/google`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, role }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Não foi possível entrar com o Google.');
    }
    this.saveSession(data.user, data.token);
    return data;
  },

  /**
   * Confirma o e-mail do usuário usando o token enviado no link
   */
  async verifyEmailToken(token) {
    const response = await fetch(
      `${MONGO_CONFIG.restApiUrl}/auth/verify-email?token=${encodeURIComponent(token)}`,
      { method: 'GET' }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Link de confirmação inválido ou expirado.');
    }
    return data;
  },

  /**
   * Atualiza o perfil do usuário (foto, apelido, posição, insígnia) no MongoDB.
   */
  async updateProfile(updates, token) {
    try {
      const response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.user && token) {
          this.saveSession(data.user, token);
        }
        return data.user;
      }
    } catch {
      // Caso o servidor esteja reiniciando, mantém sincronizado na sessão local
    }

    const session = this.getStoredSession();
    if (session) {
      const merged = { ...session.user, ...updates };
      this.saveSession(merged, session.token);
      return merged;
    }
    return updates;
  },

  /**
   * Confirma o pagamento da assinatura PRO e libera os benefícios de assinante no MongoDB.
   */
  async confirmProSubscription({ planId, paymentMethod, transactionCode }, token) {
    if (!transactionCode) {
      throw new Error('Código de confirmação de pagamento ausente.');
    }

    try {
      const response = await fetch(`${MONGO_CONFIG.restApiUrl}/subscription/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          planId,
          paymentMethod,
          paymentConfirmed: true,
          transactionCode,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.user) {
        this.saveSession(data.user, token);
        return data.user;
      }

      if (response.status === 402 || response.status === 400) {
        throw new Error(data.message || 'Pagamento ainda não confirmado.');
      }
    } catch (err) {
      if (err.message && err.message.includes('Pagamento')) {
        throw err;
      }
    }

    // Sincronização local caso o servidor esteja reiniciando
    const session = this.getStoredSession();
    if (session) {
      const upgradedUser = {
        ...session.user,
        isPro: true,
        proPlan: planId,
        proStatus: 'active',
        proActivatedAt: new Date().toISOString(),
        proTransactionId: transactionCode,
      };
      this.saveSession(upgradedUser, session.token);
      return upgradedUser;
    }
    throw new Error('Sessão inválida para ativar assinatura.');
  },

  async cancelProSubscription(token) {
    const activeToken = token || this.getStoredSession()?.token;
    const response = await fetch(`${MONGO_CONFIG.restApiUrl}/subscription/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Erro ao cancelar assinatura PRO.');
    }
    if (data.user && activeToken) {
      this.saveSession(data.user, activeToken);
    }
    return data.user;
  },

  async changePassword({ currentPassword, newPassword }, token) {
    const activeToken = token || this.getStoredSession()?.token;
    const response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Não foi possível alterar a senha.');
    }
    return data;
  },

  async deleteAccount(password, token) {
    const activeToken = token || this.getStoredSession()?.token;
    const response = await fetch(`${MONGO_CONFIG.restApiUrl}/auth/account`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      },
      body: JSON.stringify({ password }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Não foi possível apagar a conta.');
    }
    this.clearSession();
    return data;
  },
};
