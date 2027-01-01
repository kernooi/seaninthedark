import { beforeEach, expect, it, vi } from "vitest";
import { deletePhoto, finishDeletions } from "../../src/features/studio/delete";

const { db, request } = vi.hoisted(() => ({ db: vi.fn(), request: vi.fn() }));
vi.mock("../../src/features/studio/server", () => ({ db, request }));
beforeEach(() => vi.resetAllMocks());
const project = "f9b969ff-0fa4-457f-a593-fbc49bdc1d54";
const asset = "e59de323-f737-4959-a7ad-46744fe33740";
it("requires confirmation and sends just the project ID and saved version to the database", async () => {
  const form = new FormData();
  form.set("project", project);
  form.set("version", "4");
  form.set("prefixes", "not-a-file");
  await expect(deletePhoto(form, "owner")).rejects.toThrow();
  expect(db).not.toHaveBeenCalled();
  form.set("confirmation", "permanent");
  await deletePhoto(form, "owner");
  expect(db).toHaveBeenCalledWith("rpc/studio_delete_photo", "owner", {
    project,
    expected: 4,
  });
  expect(request).not.toHaveBeenCalled();
});
it("deletes only queued files and reconciles after an interrupted cleanup", async () => {
  const names = ["source.png", "atlas.jpg", "display.webp"].map(
    (name) => asset + "/" + name,
  );
  const queued = names.map((object_name) => ({ object_name }));
  db.mockResolvedValueOnce(queued)
    .mockResolvedValueOnce(queued.slice(1))
    .mockResolvedValueOnce([]);
  request
    .mockRejectedValueOnce(Error("Offline"))
    .mockResolvedValueOnce(Response.json([{}, {}]));
  await expect(finishDeletions("owner")).rejects.toThrow("Offline");
  await finishDeletions("owner");
  expect(request).toHaveBeenLastCalledWith(
    "/storage/v1/object/studio",
    "owner",
    expect.objectContaining({
      method: "DELETE",
      body: JSON.stringify({ prefixes: names.slice(1) }),
    }),
  );
  expect(db).toHaveBeenCalledTimes(3);
  expect(db).toHaveBeenLastCalledWith("rpc/studio_pending_files", "owner", {});
});
it("never requests deletion for an invalid object path", async () => {
  db.mockResolvedValue([{ object_name: asset + "/../source.jpg" }]);
  await expect(finishDeletions("owner")).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});
