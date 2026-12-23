import { village } from '../../lib/safety';
export const GET = () => new Response(JSON.stringify(village), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
