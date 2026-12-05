import { useMemo } from 'react';
import { useAuth } from '@/app/providers/authContext';
import { useQuery } from './useQuery';
import {
  clientRepository,
  lookupRepository,
  referralRepository,
  settingsRepository,
  templateRepository,
} from '@/services/repositories';

const byId = (rows = []) => Object.fromEntries(rows.map((r) => [r.id, r]));

/** Which opt-in list each heavy field comes from. Used for the development warning below. */
const HEAVY_FIELDS = {
  clients: 'clients',
  clientsById: 'clients',
  clientName: 'clients',
  referrals: 'referrals',
  referralsById: 'referrals',
  templates: 'templates',
  templatesById: 'templates',
};
const warned = new Set();

/**
 * Shared reference data for display joins and pickers.
 *
 * Users, branches, departments, roles, categories, filing types and settings always come with it
 * (two small calls, shared by every screen through the GET cache). The longer lists are loaded only
 * when the screen asks for them:
 *
 *   useLookups({ clients: true })      clients, clientsById, clientName
 *   useLookups({ referrals: true })    referrals, referralsById
 *   useLookups({ templates: true })    templates, templatesById
 *
 * Pass `enabled: false` to hold everything back (a closed drawer or modal) until it opens.
 */
export function useLookups({ enabled = true, clients: wantClients = false, referrals: wantReferrals = false, templates: wantTemplates = false } = {}) {
  const auth = useAuth();
  const isOrg = auth.isAuthenticated && auth.kind === 'org';
  const canClients = wantClients && auth.can('parties.view');
  const canReferrals = wantReferrals && auth.can('referrals.view');
  const canTemplates =
    wantTemplates &&
    auth.canAny(['legal.templates.view', 'legal.documents.view', 'legal.documents.create', 'legal.documents.edit']);

  const { data, loading, error } = useQuery(
    async () => {
      if (!isOrg) return null;
      const [lookups, settings, clients, referrals, templates] = await Promise.all([
        lookupRepository.get(),
        settingsRepository.get().catch(() => null),
        canClients ? clientRepository.list().catch(() => []) : Promise.resolve([]),
        canReferrals ? referralRepository.list().catch(() => []) : Promise.resolve([]),
        canTemplates ? templateRepository.list().catch(() => []) : Promise.resolve([]),
      ]);
      return {
        users: lookups?.users || [],
        clients: clients || [],
        branches: lookups?.branches || [],
        departments: lookups?.departments || [],
        roles: lookups?.roles || [],
        referrals: referrals || [],
        categories: lookups?.categories || [],
        templates: templates || [],
        filingTypes: lookups?.filingTypes || [],
        paymentModes: lookups?.paymentModes || [],
        gstRates: lookups?.gstRates || [],
        scopes: lookups?.scopes || [],
        settings,
      };
    },
    [isOrg, canClients, canReferrals, canTemplates],
    { enabled }
  );

  return useMemo(() => {
    const d = data || {
      users: [],
      clients: [],
      branches: [],
      departments: [],
      roles: [],
      referrals: [],
      categories: [],
      templates: [],
      filingTypes: [],
      paymentModes: [],
      gstRates: [],
      scopes: [],
      settings: null,
    };
    const usersById = byId(d.users);
    const clientsById = byId(d.clients);
    const result = {
      ...d,
      loading,
      error,
      usersById,
      clientsById,
      branchesById: byId(d.branches),
      departmentsById: byId(d.departments),
      rolesById: byId(d.roles),
      referralsById: byId(d.referrals),
      categoriesById: byId(d.categories),
      templatesById: byId(d.templates),
      userName: (id) => usersById[id]?.name || 'Unassigned',
      clientName: (id) => clientsById[id]?.name || 'Unknown client',
    };

    if (!import.meta.env.DEV) return result;
    // Development only: reading a long list that this screen did not ask for would silently be empty.
    // The fields become non-enumerable getters, so React's own prop inspection does not trigger them.
    const requested = { clients: wantClients, referrals: wantReferrals, templates: wantTemplates };
    Object.entries(HEAVY_FIELDS).forEach(([key, group]) => {
      if (requested[group]) return;
      const value = result[key];
      Object.defineProperty(result, key, {
        enumerable: false,
        get() {
          if (!warned.has(key)) {
            warned.add(key);
            console.warn(`useLookups: "${key}" was read but not requested. Call useLookups({ ${group}: true }).`);
          }
          return value;
        },
      });
    });
    return result;
  }, [data, loading, error, wantClients, wantReferrals, wantTemplates]);
}
