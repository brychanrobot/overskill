import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
  return {
    isAuthenticated: locals.isAuthenticated,
    initialToken: locals.token ?? null,
    initialUser: locals.user,
  };
};
