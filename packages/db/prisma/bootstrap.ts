import { prisma } from '../src/client.js';
import { ensureControlPlaneBootstrap } from '../src/bootstrap.js';

async function main() {
  const state = await ensureControlPlaneBootstrap(prisma);
  console.log('JoStrix database bootstrap complete.');
  console.log(JSON.stringify(state, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
