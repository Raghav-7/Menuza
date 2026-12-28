import { startSupabaseEmulator } from './supabaseEmulator.ts';

const { url } = await startSupabaseEmulator(Number(process.argv[2]));
console.log(`Test database ready at ${url}`);
