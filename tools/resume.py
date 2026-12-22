"""Regenerate public/resume.pdf after pnpm install and pip install reportlab fonttools brotli."""
from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont as OpenType
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://finnnnnt.github.io/"
LINKEDIN = "https://www.linkedin.com/in/zining-tang"
INK, GRAY, ORANGE, FAINT = "#181917", "#41433f", "#9c3d11", "#b4b2aa"
LEFT, RIGHT = 42, 570


def font(name, source, weight=None):
    face = OpenType(ROOT / "node_modules" / source)
    if weight:
        face = instantiateVariableFont(face, {"wght": weight})
    face.flavor = None
    # ReportLab embeds a separate subset for each weight.
    for record in face["name"].names:
        if record.nameID == 6:
            record.string = name.encode(record.getEncoding())
    buf = BytesIO()
    face.save(buf)
    buf.seek(0)
    pdfmetrics.registerFont(TTFont(name, buf))


grotesk = "@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2"
font("SpaceRegular", grotesk, 440)
font("SpaceBold", grotesk, 700)
font("PlexMono", "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2")

pdf = Canvas(str(ROOT / "public" / "resume.pdf"), pagesize=letter, pageCompression=1)
pdf.setTitle("Zining (Finn) Tang | Game Design and Technical Art")
pdf.setSubject("Education, internships, design projects and awards")
pdf.setAuthor("Zining Tang")
pdf.setCreator("Finn Tang")


def text(x, y, label, style="SpaceRegular", size=10.6, color=INK, link=None, right=False):
    width = pdfmetrics.stringWidth(label, style, size)
    x = x - width if right else x
    assert x >= LEFT - .5 and x + width <= RIGHT + .5, label
    pdf.setFillColor(HexColor(color))
    pdf.setFont(style, size)
    pdf.drawString(x, 792 - y, label)
    if link:
        pdf.linkURL(link, (x, 789 - y, x + width, 792 - y + size), relative=0, thickness=0)
    return x + width


def rule(y, x=LEFT, color=FAINT, width=.55):
    pdf.setLineWidth(width)
    pdf.setStrokeColor(HexColor(color))
    pdf.line(x, 792 - y, RIGHT, 792 - y)


def heading(y, title):
    end = text(LEFT, y, title.upper(), "PlexMono", 10.4, ORANGE)
    rule(y - 3.6, end + 12)
    return y + 24


def entry(y, title, date="", role=None, body=None, url=None):
    end = text(LEFT, y, title, "SpaceBold", 13, INK, url)
    if url:
        pdf.setStrokeColor(HexColor(ORANGE))
        pdf.setLineWidth(.65)
        pdf.line(LEFT, 789 - y, end, 789 - y)
    if date:
        assert RIGHT - pdfmetrics.stringWidth(date, "PlexMono", 9.3) > end + 6
        text(RIGHT, y, date, "PlexMono", 9.3, GRAY, right=True)
    if role:
        y += 15
        text(LEFT, y, role, "SpaceRegular", 11.2)
    if body:
        for phrase in body:
            for row in simpleSplit(phrase, "SpaceRegular", 10.6, RIGHT - LEFT - 3):
                y += 14.1
                text(LEFT, y, row, color=GRAY)
    return y + 24


def finish(y, page):
    print(f"Page {page}, text ends at {y - 24:.1f} pt")
    assert y - 24 < 722, "Reflow copy before publishing"
    rule(743, color=INK, width=.8)
    text(LEFT, 760, "ZINING TANG   /   GAME DESIGN + TECHNICAL ART", "PlexMono", 8.6, GRAY)
    text(RIGHT, 760, f"0{page} / 02", "PlexMono", 8.6, ORANGE, right=True)
    pdf.showPage()


text(LEFT, 63, "Zining (Finn) Tang", "SpaceBold", 33)
text(LEFT, 85, "Game designer & technical artist", "SpaceRegular", 14)
text(RIGHT, 42, "tangzining3@gmail.com", size=10.5, link="mailto:tangzining3@gmail.com", right=True)
text(RIGHT, 57, "+1 401 212 5963", size=10.5, link="tel:+14012125963", right=True)
text(RIGHT, 72, "finnnnnt.github.io", size=10.5, color=ORANGE, link=SITE, right=True)
text(RIGHT, 87, "linkedin.com/in/zining-tang", size=10.5, color=ORANGE, link=LINKEDIN, right=True)

y = heading(125, "Education & capstone")
y = entry(y, "Duke University", "In progress",
          "Master of Engineering in Game Design, Development & Innovation (GDDI)")
y = entry(y, "Please Act Normal", "Duke GDDI capstone", "Creative Director & Art Lead", [
    "Leading a team of nine developing a first-person narrative horror game. The 18-month project is in production with a planned Steam release.",
], url=SITE + "#project/pleaseactnormal")
y = entry(y, "Rhode Island School of Design", "2022 - 2026",
          "BFA in Industrial Design   /   GPA 3.73 out of 4.00   /   Semester Honors", [
              "Concentration in Computation, Technology, and Culture.",
              "Cross-registered in East Asian Studies at Brown University.",
              "Studied visual storytelling and interactive arts at Kyoto Seika University through RISD Global Summer.",
          ])
y = heading(y + 9, "Industry experience")
y = entry(y, "NetEase Games", "Summer 2026", "Technical Artist Intern, Tianxia Division")
y = entry(y, "Shanghai Lingyingti Intelligent Technology Co., Ltd.", "May - Aug 2025",
          "Remote Intern", [
              "Worked on AI glasses from concept to launch. Led the website onboarding design, prototyped interactions from user feedback and prepared investor demos.",
          ])
y = entry(y, "Ningbo Chutian Advertising Design Co., Ltd.", "May - Aug 2024", "Design Intern", [
    "Modeled and rendered industrial products in Blender and KeyShot. Created product animations and promotional visuals for clients.",
])
y = entry(y, "Ningbo Joyson Electronic Corp.", "Jun - Aug 2023", "Design and Visual Media Intern", [
    "Illustrated automated manufacturing processes for brand materials. Created workflow diagrams, infographics and posters to explain factory operations across departments.",
])
y = heading(y + 9, "Tools & techniques")
for title, skill in [
    ("Game development", "Unreal Engine 5, Blueprints, Unity, GameMaker Studio, Godot, Ren’Py, Git"),
    ("3D & technical art", "Blender, Maya, ZBrush, Substance Painter, rigging, inverse kinematics"),
    ("Industrial design", "Rhino, Grasshopper, Fusion 360, SolidWorks, KeyShot, carbon fiber layup"),
    ("Interaction & graphics", "Figma, Illustrator, Photoshop, Stable Diffusion, React, Three.js, Django"),
]:
    text(LEFT, y, title, "SpaceBold", 10.6)
    text(162, y, skill, size=10.45, color=GRAY)
    y += 19
finish(y + 5, 1)

text(LEFT, 57, "Selected work", "SpaceBold", 27)
text(RIGHT, 56, "finnnnnt.github.io/#work", "PlexMono", 10, ORANGE, SITE + "#work", right=True)
y = heading(95, "Games & interactive projects")
y = entry(y, "Tiny Escape", "Duke GDDI Game Jam", body=[
    "Took a first-person horror game from blockout to final art in five days using Unreal Engine 5.8. Created all art assets, the skybox and sound effects.",
], url=SITE + "#project/tinyescape")
y = entry(y, "Liftwell", "Unreal Engine 5", body=[
    "Built a first-person psychological horror game as a solo developer. Designed the levels, scripted object interactions and branching decisions in Blueprints and staged four endings in Sequencer.",
], url=SITE + "#project/liftwell")
y = entry(y, "Shmupformer", "GameMaker Studio", body=[
    "Developed combat systems and art for a team-built bullet hell platformer. Worked on enemy AI, attack patterns, damage calculations and difficulty balancing. Refined aiming and flight controls through playtests.",
], url=SITE + "#project/shmupformer")
y = entry(y, "Brown-RISD Game Developers", "Godot", body=[
    "Built the Dual-Reality system, first-person controls and puzzle framework for Hungry Haus. Connected its 3D world and 2D interface with CanvasLayer and signals.",
    "Created character art for Suitor’s Proposal and integrated the assets in Godot using Git and GitHub.",
])
y = heading(y + 9, "Technical art & fabrication")
y = entry(y, "Augmented reality for SANY Heavy Industry", "Tsinghua University", body=[
    "Served as technical lead supporting Cogdrive Lab on a construction planning and training platform. Defined real-time asset requirements and rigged 24 cranes and hoisting vehicles in Blender and Maya with skeletal hierarchies, inverse kinematics and deformation controls.",
])
y = entry(y, "NASA Human Exploration Rover Challenge", "RISD NASA Club", body=[
    "Modeled rover parts in Rhino, Fusion 360 and SolidWorks. Co-designed and fabricated the carbon fiber wheel assembly and brake linkage using metalworking and woodworking tools.",
], url=SITE + "#project/nasa")
y = heading(y + 9, "Awards & game jams")
y = entry(y, "AI 2025 FOR CODE", "2nd place, national", body=[
    "Built the Digital Pet web app with Django REST and GPT-4. Used facial cues and object recognition to shape the pet’s behavior and explore how a companion might encourage self-reflection.",
])
y = entry(y, "IDSA Marathon Design Competition", "2nd place, 2024", body=[
    "Co-designed a Cantonese learning card game in a five-hour team challenge. Developed the card layouts, game mechanics, 3D models and packaging in Figma, Illustrator and Blender.",
])
y = entry(y, "FateRISD: Final Bubble", "Global Game Jam 2025", body=[
    "Directed a 48-hour team project and designed the interface for a browser-based visual novel set on the RISD campus. Built branching encounters in Ren’Py for HTML5.",
], url=SITE + "#project/fate")
finish(y, 2)
pdf.save()
