// Settings for the local development database, API and AWS emulator.
// Not part of any exercise.
const sqlHost = process.env.SQL_HOST || 'sqlserver';
const sqlPort = Number(process.env.SQL_PORT || 1433);
// Local, throwaway development database. Not a real credential.
const sqlPassword = process.env.SQL_PASSWORD || 'Workshop-Dev-2026';

module.exports = {
  testId: 'FS-DOTNET-01',
  passMark: 4,
  sql: {
    server: sqlHost,
    port: sqlPort,
    user: 'sa',
    password: sqlPassword,
    database: 'Workshop',
    options: { encrypt: false, trustServerCertificate: true },
    pool: { max: 1, min: 0 },
    requestTimeout: 15000,
    connectionTimeout: 5000,
  },
  api: {
    port: Number(process.env.API_PORT || 5080),
    connectionString: `Server=${sqlHost},${sqlPort};Database=Workshop;User Id=sa;Password=${sqlPassword};Encrypt=False;TrustServerCertificate=True`,
    // Signs the sign-in tokens used on this machine only. Not a real credential.
    signingKey: 'workshop-local-development-signing-key-2026',
    issuer: 'workshop-identity',
    audience: 'workshop-api',
    users: {
      technician: { sub: 'u-102', name: 'Sam Ortiz', role: 'Technician' },
      manager: { sub: 'u-007', name: 'Dana Whitfield', role: 'Manager' },
    },
  },
  aws: {
    endpoint: process.env.AWS_ENDPOINT_URL || 'http://moto:5000',
    bucket: 'workshop-attachments',
  },
};
