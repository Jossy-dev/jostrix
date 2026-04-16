import autocannon from 'autocannon';

const url = process.env.JOSTRIX_REST_URL ?? 'http://localhost:3000/api/rest/db_placeholder/ping';
const token = process.env.JOSTRIX_REST_TOKEN ?? 'replace-me';

autocannon(
  {
    url,
    method: 'POST',
    connections: 20,
    duration: 20,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ args: [] }),
  },
  (error, result) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
      return;
    }

    console.log(result);
  },
);
