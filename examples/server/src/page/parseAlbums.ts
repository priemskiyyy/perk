import { z } from "zod";

const albums = z.object({ count: z.number() });

export const parseAlbums = (body: unknown) => albums.parse(body);
