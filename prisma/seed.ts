import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_USERS = [
  { email: "alice@demo.com", name: "Alice" },
  { email: "bob@demo.com", name: "Bob" },
  { email: "aqeel@demo.com", name: "Aqeel" },
];

async function main() {
  for (const user of SEED_USERS) {
    const upserted = await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name },
      create: user,
    });
    console.log(`Seeded user: ${upserted.name} <${upserted.email}> (${upserted.id})`);
  }
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
