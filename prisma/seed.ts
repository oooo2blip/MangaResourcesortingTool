import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tags = await prisma.tag.createMany({
    data: [
      { name: "Action", category: "GENRE" },
      { name: "Adventure", category: "GENRE" },
      { name: "Comedy", category: "GENRE" },
      { name: "Drama", category: "GENRE" },
      { name: "Fantasy", category: "GENRE" },
      { name: "Horror", category: "GENRE" },
      { name: "Romance", category: "GENRE" },
      { name: "Sci-Fi", category: "GENRE" },
      { name: "Slice of Life", category: "GENRE" },
      { name: "Mystery", category: "GENRE" },
      { name: "Shounen", category: "DEMOGRAPHIC" },
      { name: "Shoujo", category: "DEMOGRAPHIC" },
      { name: "Seinen", category: "DEMOGRAPHIC" },
      { name: "Josei", category: "DEMOGRAPHIC" },
      { name: "Isekai", category: "THEME" },
      { name: "Martial Arts", category: "THEME" },
      { name: "School", category: "THEME" },
      { name: "Supernatural", category: "THEME" },
    ],
    skipDuplicates: true,
  });
  console.log(`Seeded ${tags.count} tags`);

  const author = await prisma.author.create({
    data: { name: "Sample Author", aliases: ["Author A"] },
  });

  const user = await prisma.user.create({
    data: { username: "admin", email: "admin@manga.local" },
  });

  const manga = await prisma.manga.create({
    data: {
      title: "Sample Manga",
      alternativeTitles: ["サンプル漫画"],
      description: "A sample manga for development testing.",
      status: "ONGOING",
    },
  });

  console.log(`Seeded: author=${author.id}, user=${user.id}, manga=${manga.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
