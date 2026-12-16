import json
import re
import unittest
from pathlib import Path, PureWindowsPath


ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    "agent-ops", "agent-team", "creative", "development", "document",
    "hyperframes", "knowledge", "openai-dev", "quality", "scene-video",
    "security", "simplify", "skill-tools", "thinking", "visualization", "web-design",
}


def load_json(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


class PreferenceTests(unittest.TestCase):
    def check_skill(self, directory):
        text = (directory / "SKILL.md").read_text(encoding="utf-8")
        start, header, body = text.split("---\n", 2)
        self.assertEqual(start, "")
        self.assertIn(f"name: {directory.name}", header.splitlines())
        self.assertRegex(header, r"(?m)^description: \S")
        self.assertTrue(body.strip())
        self.assertNotRegex(text, r"\b(?:chan-skills|shub)\b")
        return body

    def test_preferences(self):
        base = ROOT / "preferences"
        self.check_skill(base / "git-message")
        self.assertEqual({p.name for p in base.glob("hub-*")}, {f"hub-{g}" for g in GROUPS})
        dependencies = load_json("references/dependencies.json")
        for group in GROUPS:
            with self.subTest(group=group):
                body = self.check_skill(base / f"hub-{group}")
                self.assertIn("](../../references/dependencies.json)", body)
                if dependencies.get(f"@{group}", {}).get("visual"):
                    self.assertIn("](../../references/visual-design.md)", body)

    def test_project_only(self):
        self.check_skill(ROOT / "references/project-only/hub-nipa")
        exclude = load_json("global.json")["exclude"]
        self.assertIsInstance(exclude, list)
        self.assertIn("hub-nipa", exclude)
        self.assertTrue(set(exclude).isdisjoint({f"hub-{g}" for g in GROUPS}))

    def test_references(self):
        routes = load_json("references/routes.json")
        self.assertEqual(set(routes), {f"@{g}" for g in GROUPS})
        for keywords in routes.values():
            self.assertIsInstance(keywords, list)
            self.assertTrue(keywords)
        recipes = load_json("references/recipes.json")
        self.assertTrue(recipes)
        for name, steps in recipes.items():
            with self.subTest(recipe=name):
                self.assertIsInstance(steps, list)
                self.assertTrue(steps)
                self.assertLessEqual(set(steps), routes.keys())
        dependencies = load_json("references/dependencies.json")
        self.assertLessEqual({k for k in dependencies if k.startswith("@")}, routes.keys())
        for path in ("references/visual-design.md", "overlays/archify.md"):
            self.assertEqual((ROOT / path).read_text(encoding="utf-8").count("- [ ] "), 35)
        self.assertTrue((ROOT / "capabilities/.gitkeep").is_file())


class CatalogTests(unittest.TestCase):
    def test_groups(self):
        files = list((ROOT / "groups").glob("*.json"))
        self.assertEqual({p.stem for p in files}, GROUPS)
        for path in files:
            with self.subTest(group=path.stem):
                group = load_json(path)
                instructions = group["instructions"]
                self.assertIsInstance(instructions, str)
                self.assertTrue(instructions.strip())
                self.assertNotRegex(instructions, r"\b(?:chan-skills|shub)\b")
                for ref in re.findall(r"\{catalog\}/([\w./-]+)", instructions, re.ASCII):
                    target = (ROOT / ref.rstrip(".")).resolve()
                    self.assertTrue(target.is_relative_to(ROOT / "references"), ref)
                    self.assertTrue(target.is_file(), ref)
                self.assertIsInstance(group.get("required", []), list)
                conditional = group.get("conditional", {})
                self.assertIsInstance(conditional, dict)
                for keywords in conditional.values():
                    self.assertIsInstance(keywords, list)
                    self.assertTrue(keywords)

    def test_external_skills(self):
        data = load_json("external.json")
        self.assertEqual(set(data), {"skills"})
        skills = data["skills"]
        self.assertIsInstance(skills, list)
        self.assertTrue(skills)
        names = set()
        for index, skill in enumerate(skills):
            with self.subTest(index=index):
                self.assertEqual(set(skill), {"name", "repo", "subpath", "ref"})
                for value in skill.values():
                    self.assertIsInstance(value, str)
                    self.assertTrue(value.strip())
                self.assertRegex(skill["name"], r"^[\w-][\w.-]*$")
                self.assertNotIn(skill["name"], names)
                names.add(skill["name"])
                self.assertRegex(skill["repo"], r"^https://[^\s/@]+/[^\s?#@]+$")
                self.assertRegex(skill["ref"], r"^[0-9a-f]{40}$")
                subpath = PureWindowsPath(skill["subpath"])
                self.assertFalse(subpath.anchor)
                self.assertNotIn("..", subpath.parts)

    def test_group_skill_references(self):
        available = {s["name"] for s in load_json("external.json")["skills"]}
        available.update(p.parent.name for p in (ROOT / "preferences").glob("*/SKILL.md"))
        for name in GROUPS:
            with self.subTest(group=name):
                group = load_json(f"groups/{name}.json")
                used = set(group.get("required", [])) | set(group.get("conditional", {}))
                self.assertLessEqual(used, available)


if __name__ == "__main__":
    unittest.main()
