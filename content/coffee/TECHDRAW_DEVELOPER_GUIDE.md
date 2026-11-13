# The Complete TechDraw & Qt Developer Guide
**A Zero-to-Hero Manual for Building Features in FreeCAD's TechDraw Workbench Without AI**

---

## Master Table of Contents (7 Phases)

- **[Phase 1: The Pre-AI Survival Playbook & FreeCAD Core Foundations](#phase-1-the-pre-ai-survival-playbook--freecad-core-foundations)**
  - [1.1 How Engineers Tackled Massive C++ Codebases Before the Era of AI](#11-how-engineers-tackled-massive-c-codebases-before-the-era-of-ai)
  - [1.2 FreeCAD C++ Idioms for a Medium-Level C++ Programmer](#12-freecad-c-idioms-for-a-medium-level-c-programmer)
  - [1.3 The Golden Rule of FreeCAD Architecture: `App` vs `Gui`](#13-the-golden-rule-of-freecad-architecture-app-vs-gui)
  - [1.4 DocumentObjects, the Property System, and the Recompute Lifecycle](#14-documentobjects-the-property-system-and-the-recompute-lifecycle)
  - [1.5 Undo/Redo Transactions and Exception Safety](#15-undoredo-transactions-and-exception-safety)
  - [1.6 Phase 1 Hands-On Self-Test](#16-phase-1-hands-on-self-test-before-we-move-to-phase-2)
- **[Phase 2: Zero-to-Hero Qt for TechDraw](#phase-2-zero-to-hero-qt-for-techdraw)**
  - [2.1 Qt Core Fundamentals: `QObject`, `Q_OBJECT`, `moc`, and Signals/Slots](#21-qt-core-fundamentals-qobject-q_object-moc-and-signalsslots)
  - [2.2 Qt Designer `.ui` Files, `uic`, and FreeCAD Custom Widgets](#22-qt-designer-ui-files-uic-and-freecad-custom-widgets)
  - [2.3 The Qt Graphics View Framework (The 2D Engine of TechDraw)](#23-the-qt-graphics-view-framework-the-2d-engine-of-techdraw)
  - [2.4 Coordinates, Scaling (`Rez`), Y-Axis Inversion, and Z-Ordering](#24-coordinates-scaling-rez-y-axis-inversion-and-z-ordering)
  - [2.5 Custom `QGraphicsItem`s: Painting, Hit-Testing, Selection & RTTI](#25-custom-qgraphicsitems-painting-hit-testing-selection--rtti)
- **[Phase 3: The TechDraw `App` Layer — Pages, Views, Geometry & 3D-to-2D Projection](#phase-3-the-techdraw-app-layer--pages-views-geometry--3d-to-2d-projection)**
  - [3.1 Complete Class Inheritance Map of `src/Mod/TechDraw/App/`](#31-complete-class-inheritance-map-of-srcmodtechdrawapp)
  - [3.2 `DrawPage` and `DrawTemplate` — The Drawing Sheet](#32-drawpage-and-drawtemplate--the-drawing-sheet)
  - [3.3 `DrawViewPart` & The 3D-to-2D OpenCASCADE Projection Pipeline](#33-drawviewpart--the-3d-to-2d-opencascade-projection-pipeline)
  - [3.4 Specialized `DrawViewPart` Subclasses](#34-specialized-drawviewpart-subclasses)
  - [3.5 Container Views & Non-3D Views (`DrawProjGroup`, `DrawViewClip`, `DrawViewSymbol`, etc.)](#35-container-views--non-3d-views-drawprojgroup-drawviewclip-drawviewsymbol-etc)
- **[Phase 4: Dimensions, Annotations, Cosmetics & Extensions](#phase-4-dimensions-annotations-cosmetics--extensions)**
  - [4.1 The Dimension Subsystem (`DrawViewDimension` & Helpers)](#41-the-dimension-subsystem-drawviewdimension--helpers)
  - [4.2 Annotations, Leaders, Balloons & Weld Symbols](#42-annotations-leaders-balloons--weld-symbols)
  - [4.3 The Cosmetic & Extension Architecture (Crucial for 2D Geometry Tools!)](#43-the-cosmetic--extension-architecture-crucial-for-2d-geometry-tools)
  - [4.4 Cross-Hatches (`DrawHatch` vs `DrawGeomHatch`)](#44-cross-hatches-drawhatch-vs-drawgeomhatch)
- **[Phase 5: The TechDraw `Gui` Layer — `ViewProvider`s, `QGSPage`, and the `QGI*` Scene Graph](#phase-5-the-techdraw-gui-layer--viewproviders-qgspage-and-the-qgi-scene-graph)**
  - [5.1 The Four-Pillar Bridge (`DrawView` ↔ `ViewProvider` ↔ `QGSPage` ↔ `QGIView`)](#51-the-four-pillar-bridge-drawview--viewprovider--qgspage--qgiview)
  - [5.2 Inside `QGIViewPart::draw()` — How a View is Built on the Screen](#52-inside-qgiviewpartdraw--how-a-view-is-built-on-the-screen)
  - [5.3 How Clicking an Edge on the Qt Canvas Updates `Gui::Selection()`](#53-how-clicking-an-edge-on-the-qt-canvas-updates-guiselection)
  - [5.4 Interactive Canvas Tools: `QGTracker` and `TechDrawHandler`](#54-interactive-canvas-tools-qgtracker-and-techdrawhandler)
- **[Phase 6: Commands, Task Panels, Preferences, Python Bindings & Build System](#phase-6-commands-task-panels-preferences-python-bindings--build-system)**
  - [6.1 FreeCAD Commands, Menus, and Toolbars (`Command*.cpp` & `Workbench.cpp`)](#61-freecad-commands-menus-and-toolbars-commandcpp--workbenchcpp)
  - [6.2 Task Panels (`Task*.ui`, `Task*`, `TaskDlg*`) — Dual-Mode Create & Edit](#62-task-panels-taskui-task-taskdlg--dual-mode-create--edit)
  - [6.3 Python Bindings (`*.pyi` + `*PyImp.cpp`) & Hybrid Python Tools](#63-python-bindings-pyi--pyimpcpp--hybrid-python-tools)
  - [6.4 Preferences, Icons (`.qrc`), and the CMake Build System](#64-preferences-icons-qrc-and-the-cmake-build-system)
- **[Phase 7: Step-by-Step Feature Blueprints & Troubleshooting Cookbook](#phase-7-step-by-step-feature-blueprints--troubleshooting-cookbook)**
  - [7.1 Blueprint A: Adding a New Command + Task Panel Dialog](#71-blueprint-a-adding-a-new-command--task-panel-dialog)
  - [7.2 Blueprint B: Adding a Brand-New `App::DocumentObject` View/Feature End-to-End](#72-blueprint-b-adding-a-brand-new-appdocumentobject-viewfeature-end-to-end)
  - [7.3 Blueprint C: Adding a New `QGraphicsItem` Primitive or Decoration Inside a View](#73-blueprint-c-adding-a-new-qgraphicsitem-primitive-or-decoration-inside-a-view)
  - [7.4 The Complete Compiler, Linker & Runtime Troubleshooting Cookbook](#74-the-complete-compiler-linker--runtime-troubleshooting-cookbook)
  - [7.5 How to Build Faster and Run TechDraw Unit Tests](#75-how-to-build-faster-and-run-techdraw-unit-tests)

---

# Phase 1: The Pre-AI Survival Playbook & FreeCAD Core Foundations

## 1.1 How Engineers Tackled Massive C++ Codebases Before the Era of AI

When you open FreeCAD for the first time, you are looking at millions of lines of C++ and Python written over 20+ years (`Copyright (c) 2002 Jürgen Riegel`). Even in `src/Mod/TechDraw` alone, there are **over 400 files** split across `App/` and `Gui/`.

A common misconception among new contributors is that veteran open-source developers "read and memorize the codebase" before writing a feature. **Nobody memorizes FreeCAD.** Before AI existed, contributors with medium C++ skills and zero prior knowledge of FreeCAD or Qt used five systematic investigative techniques to orient themselves and ship features. If you master these five techniques, you can navigate *any* C++ codebase on earth without AI.

---

### Technique 1: The "UI-String-to-Code" Trace (Finding the Entry Point in 10 Seconds)

Whenever you want to understand how FreeCAD does something—or where your new feature should live—**never start by reading base classes from top to bottom**. Instead, start from a button you can see on screen in the FreeCAD GUI.

Every toolbar button and menu item in FreeCAD has a visible **Menu Text** or **Tooltip**. Suppose you hover over a button in TechDraw and see the tooltip:
> `"Creates a new page with the default template"`
or
> `"Adds a cosmetic circle"`

In your terminal (without AI), you run `grep -rn` (or `rg` / ripgrep) inside `src/Mod/TechDraw/Gui`:

```bash
grep -rn "Creates a new page with the default template" src/Mod/TechDraw/Gui/
```

Output:
```text
src/Mod/TechDraw/Gui/Command.cpp:114:    sToolTipText = QT_TR_NOOP("Creates a new page with the default template");
```

In **one command**, you just narrowed 400+ files down to exact line 114 of [`Command.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Command.cpp#L107-L159)!
When you open [`Command.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Command.cpp#L107-L159) at that line, you immediately see:
1. **The Command Class Name**: `CmdTechDrawPageDefault`
2. **The Command Internal ID**: `"TechDraw_PageDefault"`
3. **The Icon Name**: `sPixmap = "actions/TechDraw_PageDefault"`
4. **The Exact Code Executed on Click**: `void CmdTechDrawPageDefault::activated(int iMsg)` right below the constructor!

And if you want to know **how that button got onto the toolbar or menu**, you grep for its internal ID `"TechDraw_PageDefault"`:

```bash
grep -rn "TechDraw_PageDefault" src/Mod/TechDraw/Gui/
```

That takes you straight to [`Workbench.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Workbench.cpp), where all menus and toolbars for TechDraw are assembled.

```mermaid
flowchart LR
    A["1. Hover over a similar button in FreeCAD UI"] --> B["2. Copy Tooltip text"]
    B --> C["3. grep -rn 'Tooltip' src/Mod/TechDraw/Gui/"]
    C --> D["4. Land in Command*.cpp constructor"]
    D --> E["5. Read ::activated() right below it!"]
    E --> F["6. Follow the TaskDialog or DocumentObject it creates"]
```

---

### Technique 2: Git Archaeology (`git log` & `git show` as Your Time Machine)

This is the single most powerful pre-AI secret in software engineering.
Every feature in TechDraw was once added by a human contributor in a single commit or pull request. When a contributor adds a feature, their commit touches **every single layer** that needs to know about that feature:
- `CMakeLists.txt` (build system)
- `AppTechDraw.cpp` / `AppTechDrawGui.cpp` (type registration)
- `Workbench.cpp` (toolbar/menu registration)
- `TechDraw.qrc` (icons)
- `Command*.cpp` (button handler)
- `Task*.h` / `Task*.cpp` / `Task*.ui` (dialog UI)
- `Draw*.h` / `Draw*.cpp` (backend feature)
- `QGI*.h` / `QGI*.cpp` (2D graphics item)

Instead of guessing which files you need to edit for your feature, ask `git` to show you the exact commit that first created a similar file (`--diff-filter=A` means "Added"):

```bash
git log --diff-filter=A --oneline -- src/Mod/TechDraw/Gui/TaskCosmeticCircle.cpp
```
Output:
```text
0b191c477b [TD]initial implementation of cosmetic cicle command
```

Now inspect the summary of that commit:
```bash
git show --stat 0b191c477b
```
Output from your repository:
```text
commit 0b191c477bd35263ee33f45bf75acfdbc57c926b
Author: wandererfan <wandererfan@gmail.com>
Date:   Tue Sep 19 08:41:22 2023 -0400

    [TD]initial implementation of cosmetic cicle command

 src/Mod/TechDraw/App/DrawViewPartPy.xml            |  10 +
 src/Mod/TechDraw/App/DrawViewPartPyImp.cpp         |  96 ++++++-
 src/Mod/TechDraw/App/Geometry.cpp                  |   2 +-
 src/Mod/TechDraw/App/Geometry.h                    |  17 ++
 src/Mod/TechDraw/Gui/CMakeLists.txt                |   4 +
 src/Mod/TechDraw/Gui/CommandAnnotate.cpp           | 150 ++++++++++
 src/Mod/TechDraw/Gui/Resources/TechDraw.qrc        |   1 +
 .../icons/actions/TechDraw_CosmeticCircle.svg      | 179 ++++++++++++
 src/Mod/TechDraw/Gui/TaskCosmeticCircle.cpp        | 304 +++++++++++++++++++++
 src/Mod/TechDraw/Gui/TaskCosmeticCircle.h          | 128 +++++++++
 src/Mod/TechDraw/Gui/TaskCosmeticCircle.ui         | 252 +++++++++++++++++
 src/Mod/TechDraw/Gui/Workbench.cpp                 |   3 +
 12 files changed, 1141 insertions(+), 5 deletions(-)
```

Or suppose your feature is a new type of View (like `DrawBrokenView`). Run:
```bash
git log --diff-filter=A --oneline -- src/Mod/TechDraw/App/DrawBrokenView.cpp
git show --stat 33a3c84d92
```

By running `git show 0b191c477b` or `git show 33a3c84d92` (or `git show 5ddc6ce789` for `DrawComplexSection`), you get a **complete, noise-free diff** showing *only* the lines required to wire up a brand-new feature in TechDraw, without being distracted by the other 100,000 lines in the module!

---

### Technique 3: Debugger-Driven Exploration (Letting GDB / LLDB Teach You the Call Stack)

Reading static C++ code with virtual functions and signals/slots can be confusing because when you see `requestPaint()` or `updateData(prop)`, it isn't always obvious *who* calls it or *where* it goes next.

Before AI, developers used **breakpoints as a learning tool**, not just a bug-fixing tool:
1. Build FreeCAD in `Debug` (or `RelWithDebInfo`) mode.
2. Attach `gdb` (or VS Code / CLion / Qt Creator debugger) to `./bin/FreeCAD`.
3. Put a breakpoint inside a function you want to understand—for example:
   - `b TechDraw::DrawViewPart::execute` (to see how a 3D model is projected to 2D)
   - `b TechDrawGui::QGIViewPart::draw` (to see how 2D geometry is drawn with Qt)
   - `b TechDrawGui::TaskBalloon::accept` (to see what happens when you click OK in a Task Panel)
4. Trigger the action in the FreeCAD GUI.
5. When the debugger pauses, run `bt` (backtrace / call stack).

The call stack shows you the **exact chain of 15–20 function calls** from `main()` $\rightarrow$ Qt Event Loop $\rightarrow$ `Gui::Command` / `App::Document::recompute()` $\rightarrow$ TechDraw. Stepping line-by-line with `n` (next) and `s` (step into) while inspecting variable values (`p myVar`) teaches you in 15 minutes what would take 3 days of static reading.

---

### Technique 4: The "Clone, Rename, Strip, and Wire" Pattern

No experienced FreeCAD developer ever creates `TaskMyFeature.h`, `TaskMyFeature.cpp`, and `TaskMyFeature.ui` from an empty file. FreeCAD has too many required boilerplate macros (`PROPERTY_HEADER_WITH_OVERRIDE`, `PROPERTY_SOURCE`, `Q_OBJECT`, Python XML bindings, etc.) to type from memory.

Instead, the pre-AI workflow is always:
1. **Identify the closest sibling feature** already in `src/Mod/TechDraw` (e.g., if you are building a task panel that edits a cosmetic item, pick `TaskCosVertex` or `TaskCosmeticLine`; if you are building a new view, pick `DrawViewDetail` or `DrawBrokenView`).
2. **Copy its files** (`cp TaskCosVertex.h TaskMyFeature.h`, etc.).
3. **Rename the class and include guards** inside the copied files.
4. **Strip out the inner logic** of the methods while keeping the skeleton (constructors, destructors, `accept()`, `reject()`, registration macros).
5. **Add your files to `CMakeLists.txt` and `AppTechDraw*.cpp`**, and **compile immediately** before writing your custom logic! Once an empty skeleton compiles and opens a blank dialog when you click your button, 70% of the scary integration work is already done.

---

### Technique 5: Printf / Console Tracing (`Base::Console()`)

When you don't want to wait for a full debugger session, FreeCAD has a built-in logging singleton declared in `<Base/Console.h>` that prints directly to FreeCAD's **Report View** panel and your terminal:

```cpp
#include <Base/Console.h>

// Inside any App or Gui method:
Base::Console().message("TRACE: Entering myMethod, scale = {}\n", getScale());
Base::Console().warning("WARN: Unexpected vertex index: {}\n", idx);
Base::Console().error("ERROR: Failed to find parent page!\n");
```
*(Note: Modern FreeCAD uses C++20 `std::format` syntax `{}` inside `Base::Console().message(...)`!)*

---

## 1.2 FreeCAD C++ Idioms for a Medium-Level C++ Programmer

Since you already have medium C++ skills (classes, inheritance, virtual functions, templates, pointers, STL `std::vector`), standard C++ won't surprise you. What *will* look strange at first are **FreeCAD's custom C++ macros and conventions**. Let's demystify every single one you will encounter in `src/Mod/TechDraw`.

---

### 1.2.1 FreeCAD's Custom RTTI & Type System Macros

When FreeCAD was started in 2002, standard C++ `typeid` had no ability to:
- Construct an object dynamically from a string name (e.g., `createInstanceByName("TechDraw::DrawViewPart")` when loading an `.FCStd` XML file or calling from Python).
- Query whether a class inherits from another class *without* already having an instance of that class (`Type::isDerivedFrom(...)`).

So FreeCAD built `Base::Type` and `Base::BaseClass`. Every FreeCAD DocumentObject or ViewProvider uses pairs of **Header** and **Source** macros to register itself in this type system and the property system:

| Macro in `.h` (inside `class ... {`) | Matching Macro in `.cpp` (at top level) | When is it used? |
| :--- | :--- | :--- |
| `TYPESYSTEM_HEADER();` or `TYPESYSTEM_HEADER_WITH_OVERRIDE();` | `TYPESYSTEM_SOURCE(TechDraw::MyClass, Base::ParentClass)` | Used by classes that inherit from `Base::BaseClass` or `Base::Persistence` **without** having FreeCAD `App::Property` members (e.g., [`TechDraw::CosmeticVertex`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CosmeticVertex.h#L47), [`TechDraw::CenterLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CenterLine.h#L62)). |
| `PROPERTY_HEADER_WITH_OVERRIDE(TechDraw::MyClass);` | `PROPERTY_SOURCE(TechDraw::MyClass, TechDraw::ParentClass)` | Used by all **`App::DocumentObject`** subclasses (`DrawPage`, `DrawView`, `DrawViewPart`, `DrawViewDimension`) and **`Gui::ViewProvider`** subclasses (`ViewProviderDrawingView`, `ViewProviderPage`). |

#### What do `PROPERTY_HEADER_WITH_OVERRIDE` and `PROPERTY_SOURCE` actually expand to?
You don't need to guess! When you put:
```cpp
PROPERTY_HEADER_WITH_OVERRIDE(TechDraw::DrawView);
```
inside [`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L51) and:
```cpp
PROPERTY_SOURCE(TechDraw::DrawView, App::DocumentObject)
```
inside [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L95), the C preprocessor generates:
1. `static Base::Type getClassTypeId(void);` — returns the unique `Base::Type` ID for `TechDraw::DrawView`.
2. `virtual Base::Type getTypeId(void) const override;` — returns the runtime type of the instance.
3. `static void init(void);` — registers `"TechDraw::DrawView"`, its parent `"App::DocumentObject"`, and a factory function `create()` into FreeCAD's global type registry!
4. `static void* create(void);` — calls `new TechDraw::DrawView()`.
5. A static `App::PropertyData` table that tracks all `ADD_PROPERTY_TYPE(...)` fields registered on this class.

> [!CAUTION]
> **The #1 Rookie Mistake with `PROPERTY_SOURCE`**:
> Defining `PROPERTY_SOURCE(TechDraw::MyNewView, TechDraw::DrawView)` creates the `MyNewView::init()` function, **but it does not call it!**
> Every new class that has `TYPESYSTEM_SOURCE` or `PROPERTY_SOURCE` **MUST** have its `::init()` method explicitly called once at module startup:
> - If it is in `App/`, you must add `TechDraw::MyNewClass::init();` to [`AppTechDraw.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/AppTechDraw.cpp#L88-L152) **after** its parent class's `::init()` call!
> - If it is in `Gui/`, you must add `TechDrawGui::MyNewViewProvider::init();` to [`AppTechDrawGui.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/AppTechDrawGui.cpp#L136-L169) **after** its parent class's `::init()` call!
> If you forget to call `::init()`, FreeCAD will crash or throw a `BadType` error the moment you try to create the object!

---

### 1.2.2 Type Casting in FreeCAD: `freecad_cast` vs `dynamic_cast` vs `qgraphicsitem_cast`

In TechDraw, you will see three different cast functions used depending on what kind of object you are casting:

1. **`freecad_cast<TargetType*>(ptr)`** (or `ptr->isDerivedFrom<TargetType>()`):
   - Used for any class derived from `Base::BaseClass` (all `App::DocumentObject`, `TechDraw::DrawView`, `Gui::ViewProvider`, `TechDraw::CosmeticVertex`).
   - Uses FreeCAD's fast `Base::Type` integer comparison rather than C++'s slower `dynamic_cast` across shared library boundaries.
   - Example from [`QGIView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIView.h#L109-L113):
     ```cpp
     auto partView = freecad_cast<TechDraw::DrawViewPart*>(getViewObject());
     if (partView) { /* safe to use partView */ }
     ```

2. **`qgraphicsitem_cast<TargetQGIType*>(graphicsItemPtr)`**:
   - Used in `src/Mod/TechDraw/Gui/` when casting Qt `QGraphicsItem*` pointers (such as `QGIView*`, `QGIEdge*`, `QGIVertex*`).
   - Works by checking the virtual `int type() const override` method defined via [`QGIUserTypes.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIUserTypes.h) (we will cover this deeply in Phase 2).

3. **`dynamic_cast<TargetType*>(ptr)`**:
   - Standard C++ RTTI cast. Still works everywhere in TechDraw for polymorphic classes, and you will see older TechDraw code using `dynamic_cast` and newer code using `freecad_cast`.

---

### 1.2.3 Shared Library Export Macros (`TechDrawExport` and `TechDrawGuiExport`)

Look at [`TechDrawGlobal.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/TechDrawGlobal.h#L30-L46) and [`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L48):
```cpp
class TechDrawExport DrawView : public App::DocumentObject
```
and in [`ViewProviderDrawingView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ViewProviderDrawingView.h#L49):
```cpp
class TechDrawGuiExport ViewProviderDrawingView : public Gui::ViewProviderDocumentObject ...
```

**Why are these macros there?**
TechDraw compiles into **two separate shared libraries** (`.so` on Linux, `.dll` on Windows):
1. **`TechDraw.so` (`TechDraw.pyd`)** built from `src/Mod/TechDraw/App/`
2. **`TechDrawGui.so` (`TechDrawGui.pyd`)** built from `src/Mod/TechDraw/Gui/`, which links against `TechDraw.so`.

- Any class or standalone function in `src/Mod/TechDraw/App/` that needs to be called from `src/Mod/TechDraw/Gui/` (or from unit tests) **must** be marked with `TechDrawExport`.
- Any class in `src/Mod/TechDraw/Gui/` that needs to be visible externally is marked with `TechDrawGuiExport`.

---

### 1.2.4 Signals in `App` (`fastsignals`) vs Signals in `Gui` (Qt Signals)

In [`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L108-L109), you will see:
```cpp
#include <fastsignals/signal.h>
...
fastsignals::signal<void (const DrawView*)> signalGuiPaint;
```
And in [`ViewProviderDrawingView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ViewProviderDrawingView.h#L96-L98):
```cpp
using Connection = fastsignals::scoped_connection;
Connection connectGuiRepaint;
```
Why does `DrawView` use `fastsignals::signal` instead of Qt's signals and slots?
Because `DrawView` lives in `App/`, and **`App/` is not allowed to depend on `Gui/`**, nor do `App::DocumentObject`s inherit from `QObject`.
When `DrawView::execute()` finishes calculating geometry in `App/`, it cannot call `ViewProviderDrawingView` directly (because `App` doesn't know `Gui` exists!). Instead, `DrawView` emits `signalGuiPaint(this)`. When `Gui` is running, `ViewProviderDrawingView` subscribes to `signalGuiPaint` using a C++ lambda or `std::bind`, and `fastsignals::scoped_connection` automatically disconnects the callback when the `ViewProvider` is destroyed!

---

### 1.2.5 Memory Management Rules in FreeCAD & TechDraw

As a medium C++ developer, you know that `new` without `delete` causes a memory leak, and `delete` twice causes a segfault. In FreeCAD + Qt, ownership follows three strict rules:

1. **`App::Document` owns all `App::DocumentObject`s**:
   - You **never** write `new TechDraw::DrawViewPart()` or `delete myDrawView` in feature code!
   - Instead, you ask the document to create and own it:
     ```cpp
     auto page = getDocument()->addObject<TechDraw::DrawPage>("Page");
     ```
   - And to remove it:
     ```cpp
     getDocument()->removeObject(featName);
     ```
   - Why? Because `App::Document` keeps objects alive inside the Undo/Redo stack even after they are "deleted" from the active document!

2. **Qt `QObject`s and `QGraphicsItem`s use Parent-Child Ownership**:
   - In Qt, when you create a widget or graphics item and pass a `parent` pointer (or call `addToGroup(childItem)` / `scene->addItem(item)`), **the parent or scene takes ownership of that pointer** and automatically `delete`s it when the parent is destroyed.
   - For top-level UI pointers inside a Task Widget (like the generated UI form class `Ui_TaskBalloon`), modern TechDraw uses `std::unique_ptr<Ui_TaskBalloon> ui;` (see [`TaskBalloon.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.h#L73)).

3. **TechDraw 2D Geometry (`BaseGeomPtr`, `TechDraw::VertexPtr`, `TechDraw::FacePtr`)**:
   - Inside `src/Mod/TechDraw/App/Geometry.h` and `GeometryObject.h`, projected 2D curves, vertices, and faces are managed via `std::shared_ptr` type aliases (`using BaseGeomPtr = std::shared_ptr<BaseGeom>;`).

---

## 1.3 The Golden Rule of FreeCAD Architecture: `App` vs `Gui`

Every workbench in FreeCAD (`Part`, `PartDesign`, `Sketcher`, `TechDraw`, etc.) is split into two directories:
- `src/Mod/TechDraw/App/`
- `src/Mod/TechDraw/Gui/`

```mermaid
flowchart TB
    subgraph GuiLayer ["src/Mod/TechDraw/Gui/ (TechDrawGui.so)"]
        direction TB
        Cmd["Commands & Workbench\n(Command*.cpp, Workbench.cpp)"]
        Task["Task Panels / Dialogs\n(Task*.h / .cpp / .ui)"]
        VP["ViewProviders\n(ViewProviderPage, ViewProviderViewPart, ...)"]
        Scene["Qt 2D Canvas\n(MDIViewPage -> QGVPage -> QGSPage -> QGIView*)"]
    end

    subgraph AppLayer ["src/Mod/TechDraw/App/ (TechDraw.so)"]
        direction TB
        DocObj["DocumentObjects & Extensions\n(DrawPage, DrawViewPart, DrawViewDimension, CosmeticExtension)"]
        Geom["3D-to-2D Engine & Geometry\n(ShapeExtractor, GeometryObject, BaseGeom, EdgeWalker)"]
        Cosm["Persistence Objects\n(CosmeticVertex, CosmeticEdge, CenterLine, GeomFormat)"]
    end

    Cmd -->|"Creates / Modifies via Transactions"| DocObj
    Cmd -->|"Opens"| Task
    Task -->|"Reads / Writes Properties"| DocObj
    Task -->|"Reads / Writes Visual Properties"| VP
    DocObj -.->|"fastsignals (signalGuiPaint)\n& Document Observer"| VP
    VP <-->|"Owns / Updates"| Scene
    Scene -->|"Reads 2D Geometry (BaseGeom, Vertex)"| Geom
    DocObj -->|"Runs HLR & Stores"| Geom
    DocObj -->|"Holds Lists of"| Cosm
```

### Why does FreeCAD enforce this separation so strictly?
Because FreeCAD can run in **headless / console mode** (`FreeCADCmd` or `import FreeCAD` inside a standard Python script on a Linux server with no monitor or X11/Wayland display)!
- In headless mode, **only `TechDraw.so` (`App`) is loaded**. `TechDrawGui.so` (`Gui`) is not loaded at all.
- A Python script or unit test (`./bin/FreeCADCmd -t TestTechDrawApp`) can create a `DrawPage`, add a `DrawViewPart` of a 3D box, add a `DrawViewDimension`, recompute the document, and query the exact 2D projected edges and dimension values without a single window or `QGraphicsView` existing!

### What is allowed in `App/` vs `Gui/`?

| Layer | What belongs here? | What is FORBIDDEN here? |
| :--- | :--- | :--- |
| **`src/Mod/TechDraw/App/`** | • `App::DocumentObject` subclasses (`Draw*`)<br>• Mathematical 3D-to-2D projections (OpenCASCADE `TopoDS_Shape`, `HLRBRep_Algo`)<br>• Data properties (`Scale`, `Direction`, `X`, `Y`, `References2D`)<br>• Non-GUI Qt value types (`QString`, `QPointF`, `QRectF`, `QDomDocument` for XML/SVG parsing) | ❌ `#include <Gui/...>`<br>❌ `QWidget`, `QDialog`, `QPainter`, `QGraphicsItem`, `QGraphicsScene`<br>❌ Popping up `QMessageBox` dialogs (would crash headless mode!) |
| **`src/Mod/TechDraw/Gui/`** | • `Gui::ViewProviderDocumentObject` subclasses (`ViewProvider*`)<br>• Visual properties (`LineWidth`, `Color`, `ShowFrame`, `StackOrder`)<br>• `QGraphicsScene` (`QGSPage`), `QGraphicsView` (`QGVPage`), `QGraphicsItem`s (`QGI*`)<br>• Commands (`Command*.cpp`) and Task Panels (`Task*.cpp`, `.ui`) | ❌ Storing persistent model geometry that isn't saved in an `App::Property` or `ViewProvider` property.<br>❌ Doing heavy 3D OpenCASCADE boolean/HLR math inside `paint()`! |

> [!TIP]
> **Wait—why do some `DrawView*` classes in `App` have properties like `X`, `Y`, `Scale`, `Rotation`, or `Caption`, while `ViewProvider*` classes in `Gui` have `Color`, `LineWidth`, and `StackOrder`?**
> Ask yourself: *"Does this property change the engineering meaning or geometry of the drawing if someone exports or recomputes the document in headless Python?"*
> - Where a view sits on the page (`X`, `Y`), its `Scale`, and its `Direction` affect bounding boxes, automatic scaling, and projection math $\rightarrow$ **`App` (`DrawView`)**.
> - What color a line is painted on screen or whether the dashed view frame is shown $\rightarrow$ **`Gui` (`ViewProviderDrawingView` / `ViewProviderViewPart`)**.

---

## 1.4 DocumentObjects, the Property System, and the Recompute Lifecycle

In FreeCAD, an `.FCStd` file is a ZIP archive containing `Document.xml` (for `App` objects) and `GuiDocument.xml` (for `Gui` ViewProviders).
Every item you see in FreeCAD's **Model Tree View** (a `Page`, a `View`, a `Section`, a `Dimension`, a `Balloon`, a `LeaderLine`) is an instance of a C++ class derived from [`App::DocumentObject`](file:///home/mohamed/FreeCAD/src/App/DocumentObject.h).

Let's trace how [`TechDraw::DrawView`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h) works as an `App::DocumentObject`.

---

### 1.4.1 Declaring and Initializing Properties

In FreeCAD, you never store persistent state in plain C++ member variables like `double m_scale;` if it needs to be saved to disk, edited in the Property Editor, or Undo/Redo'd. Instead, you use **`App::Property` subclasses**.

#### Step 1: Declare the Property in the `.h` file
Open [`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L58-L68):
```cpp
class TechDrawExport DrawView : public App::DocumentObject
{
    Q_DECLARE_TR_FUNCTIONS(TechDraw::DrawView)
    PROPERTY_HEADER_WITH_OVERRIDE(TechDraw::DrawView);

public:
    DrawView();
    ~DrawView() override = default;

    App::PropertyDistance X;
    App::PropertyDistance Y;
    App::PropertyBool LockPosition;
    App::PropertyFloatConstraint Scale;

    App::PropertyEnumeration ScaleType;
    App::PropertyAngle Rotation;
    App::PropertyString Caption;
    App::PropertyVector CaptionLocation;
    App::PropertyEnumeration CaptionSnap;
```

#### Step 2: Register the Property in the Constructor in the `.cpp` file
Open [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L97-L118):
```cpp
DrawView::DrawView():
    autoPos(true),
    mouseMove(false),
    m_overrideKeepUpdated(false)
{
    static const char *group = "Base";
    ADD_PROPERTY_TYPE(X, (0.0), group, App::Prop_None, "X position");
    ADD_PROPERTY_TYPE(Y, (0.0), group, App::Prop_None, "Y position");
    ADD_PROPERTY_TYPE(LockPosition, (false), group, App::Prop_Output, "Lock View position to parent Page or Group");
    ADD_PROPERTY_TYPE(Rotation, (0.0), group, App::Prop_Output, "Rotation in degrees counterclockwise");

    ScaleType.setEnums(ScaleTypeEnums);
    ADD_PROPERTY_TYPE(ScaleType, (prefScaleType()), group, App::Prop_Output, "Scale Type");
    ADD_PROPERTY_TYPE(Scale, (prefScale()), group, App::Prop_None, "Scale factor of the view...");
```

Look closely at the 5 arguments of `ADD_PROPERTY_TYPE`:
```cpp
ADD_PROPERTY_TYPE(PropertyName, (DefaultValue), GroupString, PropertyTypeFlags, DocString);
```
1. **`PropertyName`**: The exact name of the C++ member variable (`X`, `Scale`, etc.). This also becomes its Python attribute name (`view.Scale`) and its XML tag in `Document.xml`!
2. **`(DefaultValue)`**: Enclosed in parentheses! Initializes the property value.
3. **`GroupString`**: Which collapsible section in FreeCAD's Property Editor this property appears under (e.g., `"Base"`, `"Projection"`, `"HLR Parameters"`, `"Format"`).
4. **`PropertyTypeFlags`** (`App::PropertyType`):
   - `App::Prop_None`: Normal property. Changing it **touches** the object and marks it as needing a `recompute()` (`execute()`).
   - `App::Prop_Output`: Changing this property does **NOT** trigger a recompute of dependent objects (Look at `LockPosition` and `Caption` above: changing the caption text doesn't require re-running 3D OpenCASCADE projection!).
   - `App::Prop_ReadOnly`: Greyed out in the Property Editor.
   - `App::Prop_Hidden`: Hidden in the Property Editor UI.
   - `App::Prop_Transient`: Not saved to the `.FCStd` file on disk.
5. **`DocString`**: Tooltip shown when the user hovers over the property in the Property Editor.

#### Common `App::Property` Types Used Across TechDraw
| Property Class | C++ Value Type (`getValue()` / `setValue(...)`) | Example in TechDraw |
| :--- | :--- | :--- |
| `App::PropertyBool` | `bool` | `LockPosition`, `CoarseView`, `Perspective` |
| `App::PropertyInteger` | `long` | `StackOrder` |
| `App::PropertyFloat` / `PropertyFloatConstraint` | `double` | `Scale`, `LineWidth` |
| `App::PropertyDistance` / `PropertyLength` | `double` (in internal `mm`, displayed with user units in UI) | `X`, `Y`, `Focus` |
| `App::PropertyAngle` | `double` (in degrees) | `Rotation` |
| `App::PropertyString` / `PropertyStringList` | `const char*` / `std::vector<std::string>` | `Caption`, `Annotation::Text` |
| `App::PropertyVector` / `PropertyVectorList` | `Base::Vector3d` / `std::vector<Base::Vector3d>` | `Direction`, `XDirection`, `WayPoints` |
| `App::PropertyEnumeration` | `long` index or `const char*` string (`isValue("Page")`) | `ScaleType`, `Balloon::BubbleShape` |
| `App::PropertyColor` | `Base::Color` | `Color`, `FillColor` |
| `App::PropertyLink` | `App::DocumentObject*` (points to 1 object) | `DrawPage::Template`, `DrawViewSection::BaseView` |
| `App::PropertyLinkList` | `std::vector<App::DocumentObject*>` | `DrawPage::Views`, `DrawViewPart::Source` |
| `App::PropertyLinkSubList` | Links to objects **plus** sub-element strings (`"Edge1"`, `"Vertex0"`) | `DrawViewDimension::References2D` |

> [!NOTE]
> Whenever you register a property with `ADD_PROPERTY_TYPE`, FreeCAD **automatically** gives you:
> - Saving & loading to/from `.FCStd` XML files
> - Undo/Redo snapshots whenever the property changes inside a transaction
> - Automatic UI editing in the Property Editor (Data / View tabs)
> - Automatic Python exposure (`App.ActiveDocument.View.Scale = 2.0`)
> - Expression Engine binding (users can click the $f(x)$ icon in the Property Editor and bind `Scale` to a Spreadsheet cell!)

---

### 1.4.2 The Lifecycle of a DocumentObject (`onChanged` vs `mustExecute` vs `execute`)

When you or a user changes a property on a TechDraw object (for example, `view->Scale.setValue(2.0)`), what happens? Understanding the exact order of virtual method calls is critical so you never cause infinite loops.

```mermaid
sequenceDiagram
    actor Caller as User / TaskDialog / Python
    participant Prop as App::Property (e.g. Scale)
    participant Obj as TechDraw::DrawViewPart (App)
    participant Doc as App::Document
    participant VP as TechDrawGui::ViewProviderViewPart (Gui)
    participant QGI as TechDrawGui::QGIViewPart (Qt Scene)

    Caller->>Prop: Scale.setValue(2.0)
    Prop->>Obj: onBeforeChange(&Scale)
    Note over Prop: Internal value updated to 2.0<br/>Property marked 'Touched'
    Prop->>Obj: onChanged(&Scale)
    Obj->>Doc: notifies Document observer
    Doc->>VP: updateData(&Scale)
    Note over Obj,Doc: Object is now TOUCHED, waiting for Document::recompute()
    Caller->>Doc: recompute() / recomputeFeature()
    Doc->>Obj: mustExecute() -> returns 1 (true)
    Doc->>Obj: recompute() -> calls execute()
    Note over Obj: Runs 3D HLR projection at Scale=2.0
    Obj->>Obj: requestPaint() -> emits signalGuiPaint(this)
    Obj-->>VP: onGuiRepaint(dv)
    VP->>QGI: updateView(true) -> draw()
```

Let's examine the four lifecycle methods every TechDraw developer must know:

#### 1. `void onBeforeChange(const App::Property* prop)`
- **When it runs**: Immediately *before* `prop`'s value is overwritten.
- **What it's for**: If you need to know the *old* value of `prop` before it disappears (for example, in [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L172-L182), marking the *old* parent owner as touched before changing `Owner`).

#### 2. `void onChanged(const App::Property* prop)`
- **When it runs**: Immediately *after* `prop->setValue(...)` finishes, **every single time** a property is modified (even before `recompute()` is called, and even while a file is loading from disk!).
- **What it's for**: Lightweight bookkeeping—such as toggling another property's `ReadOnly` status (like when `ScaleType` changes from `"Page"` to `"Custom"` in [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L203-L218)) or requesting a quick repaint for properties that don't require full 3D recomputation (like `Caption`).
- **Two Golden Rules of `onChanged()`**:
  1. **Always check `if (isRestoring())`**! When FreeCAD opens a saved `.FCStd` file, it sets properties one by one in arbitrary order. If `ScaleType` is restored before the view is linked to its `DrawPage`, trying to access `findParentPage()` or running logic during restore can crash or corrupt saved values! That's why [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L198-L201) has:
     ```cpp
     if (isRestoring()) {
         App::DocumentObject::onChanged(prop);
         return;
     }
     ```
  2. **Avoid calling `execute()` or `recomputeFeature()` inside `onChanged()`**! Look at the warning comment at the top of [`DrawView::onChanged`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L186-L188):
     ```cpp
     // Coding note: calling execute, recompute or recomputeFeature inside an onChanged
     // method can create infinite loops if the called method changes a property. In general
     // don't do this!
     ```

#### 3. `short mustExecute() const`
- **When it runs**: During `Document::recompute()`, FreeCAD asks each object: *"Do you need your `execute()` method called?"*
- **How to write it**: Check `!isRestoring()`, then check `Property.isTouched()` on the properties that require recalculating geometry, and finally delegate to `ParentClass::mustExecute()`.
  Here is how [`DrawView.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.cpp#L276-L289) implements it:
  ```cpp
  short DrawView::mustExecute() const
  {
      if (!isRestoring()) {
          if (Scale.isTouched() ||
              ScaleType.isTouched()) {
              return 1;
          }
      }
      return App::DocumentObject::mustExecute();
  }
  ```

#### 4. `App::DocumentObjectExecReturn* execute()`
- **When it runs**: During `Document::recompute()` (or `recomputeFeature()`), in topological dependency order (if View B depends on View A, FreeCAD's DAG solver guarantees View A's `execute()` runs before View B's `execute()`).
- **What it's for**: The heavy lifting! Extracting 3D shapes, projecting edges, computing dimension geometry, etc., and at the end calling `requestPaint()` and returning `App::DocumentObject::execute()` (which is `App::DocumentObject::StdReturn`, i.e., `nullptr` meaning success, or `new App::DocumentObjectExecReturn("Error message")` if it failed).

---

### 1.4.3 How an `App::DocumentObject` Knows Which `Gui::ViewProvider` to Create

Look at [`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L86-L88):
```cpp
/// returns the type name of the ViewProvider
const char* getViewProviderName() const override {
    return "TechDrawGui::ViewProviderDrawingView";
}
```
Notice how clever this is!
- `DrawView` is in `App/`. It does **not** `#include "ViewProviderDrawingView.h"` (which is in `Gui/`).
- Instead, it just returns the **string name** `"TechDrawGui::ViewProviderDrawingView"`.
- When FreeCAD is running in GUI mode and `getDocument()->addObject<TechDraw::DrawView>("MyView")` is called, `Gui::Document` asks the new `DrawView` for `getViewProviderName()`, looks up `"TechDrawGui::ViewProviderDrawingView"` in the `Base::Type` registry (which was registered in `AppTechDrawGui.cpp`!), instantiates it, and attaches it to the `DrawView`!

---

## 1.5 Undo/Redo Transactions and Exception Safety

Whenever a user clicks a toolbar button or clicks **OK** / **Cancel** in a Task Dialog, they expect `Ctrl+Z` (Undo) and `Ctrl+Y` (Redo) to undo or redo the entire operation cleanly in one step.

In FreeCAD, this is controlled by **Transactions** (also called Command blocks):

### Pattern 1: Inside a Simple Toolbar Command (`Command*.cpp`)
Look back at [`CmdTechDrawPageDefault::activated`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Command.cpp#L128-L147):
```cpp
openCommand(QT_TRANSLATE_NOOP("Command", "Drawing create page")); // 1. Start Undo transaction

auto page = getDocument()->addObject<TechDraw::DrawPage>("Page");
// ... create objects and set properties ...

updateActive();  // 2. Recompute active document
commitCommand(); // 3. Commit Undo transaction!
```
Everything modified on `App::Document` and `Gui::Document` between `openCommand(...)` and `commitCommand()` is bundled into a single Undo item named `"Drawing create page"` in the Edit $\rightarrow$ Undo menu!

### Pattern 2: Inside an Interactive Task Dialog (`Task*.cpp`)
When a user opens a Task Panel in the combo view, adjusts spinboxes with live preview on the page, and then clicks either **OK** or **Cancel**:
1. When the Task Panel starts (or before creating the object):
   ```cpp
   Gui::Command::openCommand(QT_TRANSLATE_NOOP("Command", "Create My Feature"));
   ```
2. As the user tweaks UI controls in the Task Panel, properties on the `DocumentObject` are updated live.
3. If the user clicks **OK** (`TaskMyFeature::accept()`):
   ```cpp
   Gui::Command::commitCommand();
   ```
4. If the user clicks **Cancel** (`TaskMyFeature::reject()`):
   ```cpp
   Gui::Command::abortCommand();
   ```
   **What does `abortCommand()` do?** It automatically rolls back every single object creation, deletion, and property modification made since `openCommand(...)`, restoring the document to the exact state it was in before the dialog opened!

> [!WARNING]
> **Critical Transaction Pitfall (`DimRepairStuckOnCancel` class of bugs)**:
> Every `openCommand()` **must** be paired with either `commitCommand()` on `accept()` or `abortCommand()` on `reject()`. If you call `openCommand()` when opening a dialog and forget to call `abortCommand()` in `reject()`, the transaction stays open or leaves half-baked changes in the document! (In fact, look at commit `a5d5720fef` and `024f80c8de` in `git log`—even seasoned contributors occasionally have to fix transaction pairing in dialogs!)

---

## 1.6 Phase 1 Hands-On Self-Test (Before We Move to Phase 2)

To prove to yourself that you already have the pre-AI tools to explore `src/Mod/TechDraw`, try following this 60-second mental trace:
1. Suppose a user clicks the **"Insert Balloon Annotation"** button in TechDraw.
2. If you run `grep -rn "Insert Balloon" src/Mod/TechDraw/Gui/`, you will land in `src/Mod/TechDraw/Gui/CommandAnnotate.cpp` inside `CmdTechDrawBalloon`.
3. Inside `CmdTechDrawBalloon`, you see it activates a canvas mouse handler (`TechDrawHandler`), which calls `QGSPage::createBalloon`, which creates a `TechDraw::DrawViewBalloon` (`App` object), whose `getViewProviderName()` returns `"TechDrawGui::ViewProviderBalloon"` (`Gui` ViewProvider), which creates a `TechDrawGui::QGIViewBalloon` (`Qt` graphics item), and double-clicking it opens `TechDrawGui::TaskDlgBalloon` (`TaskBalloon.ui` / `.cpp`)!

---

*End of Phase 1. Phase 2 will cover **Zero-to-Hero Qt for TechDraw (Widgets, Signals/Slots, `.ui` Files, and the `QGraphicsView` 2D Engine)**.*


---

# Phase 2: Zero-to-Hero Qt for TechDraw
**(Widgets, Signals/Slots, `.ui` Files, and the `QGraphicsView` 2D Engine)**

If you have never used Qt before, opening `src/Mod/TechDraw/Gui/` can feel like reading a dialect of C++ from another planet: you see keywords that aren't in standard C++ (`Q_OBJECT`, `Q_SLOTS`, `Q_SIGNALS`, `emit`), strange `#include "ui_TaskBalloon.h"` files that don't exist in the source tree, and classes starting with `Q`, `QGI`, `QGS`, and `QGV`.

The good news: **TechDraw only uses two parts of Qt**, and both are surprisingly simple once someone explains the mental model behind them:
1. **Qt Widgets (`QWidget`, `.ui` files, Signals & Slots)** — used to build the **Task Panels** (the side-panel dialogs with spinboxes, combo boxes, and buttons) and **Preference Pages**.
2. **Qt Graphics View Framework (`QGraphicsScene`, `QGraphicsView`, `QGraphicsItem`)** — the 2D drawing canvas where TechDraw renders pages, views, edges, vertices, dimensions, and balloons.

Let's build your Qt knowledge from zero to complete mastery.

---

## 2.1 Qt Core Fundamentals: `QObject`, `Q_OBJECT`, `moc`, and Signals/Slots

### 2.1.1 What is `QObject` and What Does the `Q_OBJECT` Macro Do?

In Qt, [`QObject`](https://doc.qt.io/qt-6/qobject.html) is the base class of almost everything interactive (all `QWidget`s, `QGraphicsScene`, `QGraphicsObject`, timers, etc.).
Look at [`TaskBalloon.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.h#L47-L50):
```cpp
class TaskBalloon : public QWidget // (Note: QWidget inherits from QObject)
{
    Q_OBJECT
```

Why is `Q_OBJECT` at the top of the class, and why do you get bizarre linker errors (`undefined reference to vtable for TechDrawGui::TaskBalloon`) if you add or remove it without CMake noticing?

Because **Qt extends C++ using a code generator called `moc` ( the Meta-Object Compiler)**:
1. Before your C++ compiler (`g++` or `clang++`) compiles `TaskBalloon.cpp`, CMake runs Qt's `moc` tool (`CMAKE_AUTOMOC ON`) on `TaskBalloon.h`.
2. `moc` sees the `Q_OBJECT` macro, parses your header file, and **generates a hidden C++ source file** (`moc_TaskBalloon.cpp`) inside your build directory!
3. That generated file implements the functions declared inside `Q_OBJECT`—specifically, the lookup tables that make **Signals and Slots** and dynamic string translation (`tr("...")`) work!

---

### 2.1.2 Signals and Slots Explained for a C++ Programmer

Suppose you have a spinbox on screen (`ui->qsbShapeScale`) and when the user changes its number, you want your function `TaskBalloon::onShapeScaleChanged()` to run.

In plain C++, you might pass a `std::function` callback or implement an `Observer` interface. In Qt, every widget has:
- **Signals**: Events the object broadcasts when something happens to it (e.g., `QPushButton::clicked`, `QLineEdit::textChanged`, `QuantitySpinBox::valueChanged`).
  - *Crucial fact*: **You never write the `.cpp` body of a Signal function!** `moc` generates the body of every function listed under `Q_SIGNALS:` (or `signals:`). To trigger a signal you defined yourself, you just call it like a normal function (optionally prefixed with `Q_EMIT` or `emit`, which is literally an empty macro `#define emit` for human readability!).
- **Slots**: Normal C++ member functions listed under `Q_SLOTS:` (or `private Q_SLOTS:` / `public Q_SLOTS:`) that you write in your `.cpp` file to react to signals. (In modern Qt5/Qt6, any normal member function or C++ lambda can also act as a slot!).

#### How You Wire a Signal to a Slot (`QObject::connect`)
Look at [`TaskBalloon.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.cpp#L58-L80):

```cpp
// 1. Simple connection: when the user types in the QLineEdit (ui->leText),
//    call this->onTextChanged()
connect(ui->leText, &QLineEdit::textChanged,
        this, &TaskBalloon::onTextChanged);

// 2. Overloaded signal connection: QuantitySpinBox::valueChanged has two overloads:
//    valueChanged(double) and valueChanged(const Base::Quantity&).
//    qOverload<double>(...) tells C++ which function pointer overload we want!
connect(ui->qsbShapeScale, qOverload<double>(&QuantitySpinBox::valueChanged),
        this, &TaskBalloon::onShapeScaleChanged);
```

Here is the signature of `connect` you will write 99% of the time:
```cpp
connect(senderPointer,   &SenderClass::signalName,
        receiverPointer, &ReceiverClass::slotName);
```

```mermaid
sequenceDiagram
    actor User
    participant SpinBox as ui->qsbShapeScale (QuantitySpinBox)
    participant QtMeta as Qt Meta-Object System (connect)
    participant Task as TaskBalloon (Your QWidget)
    participant Feat as DrawViewBalloon (App Feature)

    User->>SpinBox: Clicks Up Arrow (1.0 -> 1.2)
    SpinBox->>QtMeta: Emits valueChanged(1.2)
    QtMeta->>Task: Calls onShapeScaleChanged()
    Task->>SpinBox: Reads ui->qsbShapeScale->value().getValue()
    Task->>Feat: ShapeScale.setValue(1.2)
    Task->>Task: recomputeFeature()
```

> [!TIP]
> **Preventing Signal Loops with `QSignalBlocker` or `blockSignals(true)`**:
> Suppose in your code you programmatically set `ui->qsbShapeScale->setValue(2.0)` to initialize the UI from the feature's existing property.
> Calling `setValue(2.0)` on a spinbox **will emit `valueChanged(2.0)`** if you already `connect`ed it!
> That is why in [`TaskBalloon.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.cpp#L58-L59) you either:
> 1. Call `setValue(...)` **before** calling `connect(...)`, OR
> 2. Temporarily block signals while updating the UI from code:
>    ```cpp
>    QSignalBlocker blocker(ui->qsbShapeScale); // blocks signals until end of scope!
>    ui->qsbShapeScale->setValue(newVal);
>    ```

---

### 2.1.3 Essential Qt Value Types Used Everywhere in TechDraw

Qt provides its own string and 2D math value classes. Here is how they map to standard C++ and FreeCAD types:

| Qt Type | What It Is | How to Convert To/From C++ or FreeCAD Types |
| :--- | :--- | :--- |
| **`QString`** | UTF-16 Unicode string used by all Qt widgets and SVG/XML APIs. | • `std::string` $\rightarrow$ `QString`: `QString::fromStdString(str)` or `QString::fromUtf8(str.c_str())`<br>• `QString` $\rightarrow$ `std::string`: `qstr.toStdString()`<br>• Literal: ` QStringLiteral("Hello")` or `QLatin1String("Hello")` |
| **`QPointF`** | 2D floating-point coordinate `(double x, double y)`. | • `QPointF(v.x, v.y)` $\leftrightarrow$ `Base::Vector3d(pt.x(), pt.y(), 0.0)`<br>• Or use [`DrawUtil::toVector3d(qpt)`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawUtil.h) / `DrawUtil::toQPointF(vec)` |
| **`QRectF`** | 2D floating-point rectangle `(left, top, width, height)`. | • Useful methods: `rect.width()`, `rect.height()`, `rect.center()`, `rect.contains(pt)`, `rect.united(otherRect)`, `rect.adjusted(-dx, -dy, dx, dy)` |
| **`QColor`** | RGBA color used by `QPen` and `QBrush`. | • `Base::Color` $\rightarrow$ `QColor`: `fcColor.asValue<QColor>()`<br>• `QColor` $\rightarrow$ `Base::Color`: `Base::Color::fromValue<QColor>(qcol)` |

---

## 2.2 Qt Designer `.ui` Files, `uic`, and FreeCAD Custom Widgets

When you look at any Task Panel in `src/Mod/TechDraw/Gui/`, it always comes as a **triplet of 3 files**:
1. [`TaskBalloon.ui`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.ui) — An XML file describing the layout (grids, labels, spinboxes, combo boxes). You can edit this visually in **Qt Designer** (or **Qt Creator**) by dragging and dropping widgets, or directly in a text editor!
2. [`TaskBalloon.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.h) — Declares `class TaskBalloon : public QWidget` and `class TaskDlgBalloon : public Gui::TaskView::TaskDialog`.
3. [`TaskBalloon.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.cpp) — Includes `#include "ui_TaskBalloon.h"` and wires the UI widgets to the `App` feature.

### Where does `#include "ui_TaskBalloon.h"` come from?
Just like `moc` processes `Q_OBJECT` in `.h` files, CMake runs Qt's **User Interface Compiler (`uic`)** (`CMAKE_AUTOUIC ON`) on every `Task*.ui` XML file!
- `uic` reads `TaskBalloon.ui` and generates a C++ header file named `ui_TaskBalloon.h` in your build folder.
- Inside `ui_TaskBalloon.h` is a generated C++ class named `Ui_TaskBalloon` that has a public pointer member for every widget you named in Qt Designer (`ui->leText`, `ui->qsbShapeScale`, `ui->comboBubbleShape`, etc.) and a method called `setupUi(QWidget* parent)`.
- When you call `ui->setupUi(this);` on line 56 of [`TaskBalloon.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskBalloon.cpp#L56), it instantiates all those widgets, arranges them in layouts inside your `TaskBalloon` widget, and sets their initial labels!

### Standard Qt Widgets vs FreeCAD Custom Widgets in `.ui` Files
In TechDraw `.ui` files, you will use both standard Qt widgets and FreeCAD's CAD-aware widgets:

| Widget Class | Typical Variable Prefix in TechDraw | Purpose & Key Methods |
| :--- | :--- | :--- |
| `QLabel` | `lbl...` | Static text label (`setText(QString)`). |
| `QLineEdit` | `le...` | Single-line text input (`text()`, `setText(QString)`, signal `textChanged`). |
| `QPushButton` | `pb...` | Clickable button (`setText`, `setEnabled(bool)`, signal `clicked(bool)`). |
| `QCheckBox` | `cb...` | Boolean checkbox (`isChecked()`, `setChecked(bool)`, signal `toggled(bool)`). |
| `QComboBox` | `combo...` / `cb...` | Dropdown list (`currentIndex()`, `setCurrentIndex(int)`, `addItem(QString)`, signal `currentIndexChanged(int)`). |
| `QGroupBox` | `gb...` | Framed box around related controls; can have a checkbox in its title (`isChecked()`, signal `toggled(bool)`). |
| `QSpinBox` / `QDoubleSpinBox` | `sb...` / `dsb...` | Standard unitless integer or float spinbox (`value()`, `setValue(...)`, signal `valueChanged`). |
| **`Gui::QuantitySpinBox`** | `qsb...` | **FreeCAD's Unit-Aware SpinBox!** Handles `mm`, `in`, `°`, expressions ($f(x)$), and user unit preferences. Use `setUnit(Base::Unit::Length)`, `setValue(double)`, `value().getValue()`, signal `qOverload<double>(&QuantitySpinBox::valueChanged)`. |
| **`Gui::ColorButton`** | `cc...` / `...Color` | **FreeCAD's Color Picker Button!** Opens a color swatch dialog when clicked. Use `setColor(QColor)`, `color()`, signal `&ColorButton::changed`. |
| **`TechDrawGui::VectorEditWidget`** | `ve...` | **TechDraw's Custom 3D Vector Input Widget** ([`Widgets/VectorEditWidget.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Widgets/VectorEditWidget.h))—provides X, Y, Z spinboxes in one reusable component (`setValue(Base::Vector3d)`, signal `valueChanged(Base::Vector3d)`). |
| **`TechDrawGui::CompassWidget`** | `compass...` | **TechDraw's Custom 2D Angle/Direction Dial** ([`Widgets/CompassWidget.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Widgets/CompassWidget.h)) used in Section and ComplexSection task panels. |

---

## 2.3 The Qt Graphics View Framework (The 2D Engine of TechDraw)

While FreeCAD's 3D viewport uses OpenInventor (Coin3D) to render 3D meshes, **TechDraw's 2D drawing page does NOT use Coin3D at all.**
Instead, TechDraw uses Qt's 2D retained-mode canvas engine: **The Qt Graphics View Framework**.

If you understand three classes—`QGraphicsScene`, `QGraphicsView`, and `QGraphicsItem`—you understand the entire rendering engine of TechDraw.

---

### 2.3.1 The Graphics View Triad: Scene, View, and Items

Think of the Qt Graphics View Framework like a movie set:
1. **The World (`QGraphicsScene` $\rightarrow$ [`TechDrawGui::QGSPage`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.h))**:
   - An infinite 2D coordinate plane that holds and owns all the 2D items on a drawing page (the SVG paper template, all views, dimensions, balloons, leader lines).
   - It handles spatial indexing (via a BSP tree so hit-testing 10,000 edges under your mouse cursor takes microseconds), selection state, and event propagation.
   - It can also render its contents directly to an `SVG` file or a `PDF` printer (`PagePrinter`) even without a screen viewport!
2. **The Camera / Window (`QGraphicsView` $\rightarrow$ [`TechDrawGui::QGVPage`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGVPage.h))**:
   - A scrollable, zoomable, pannable `QWidget` viewport looking at the `QGSPage` scene.
   - Lives inside [`TechDrawGui::MDIViewPage`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/MDIViewPage.h) (which is the FreeCAD MDI tab at the bottom of your main window).
   - Handles zooming with the mouse wheel, panning (via `QGVNavStyle*`), and OpenGL/raster viewport updates.
3. **The Actors (`QGraphicsItem` / `QGraphicsItemGroup` $\rightarrow$ [`TechDrawGui::QGIView`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIView.h) & `QGI*` classes)**:
   - Every visual object inside `QGSPage` is a `QGraphicsItem`!
   - `QGraphicsItem`s form a **parent-child tree** inside the scene:
     - When you move or rotate a parent `QGIViewPart` on the page, all of its child `QGIEdge`s, `QGIVertex`s, `QGIFace`s, and attached `QGIViewDimension`s or `QGIViewBalloon`s **automatically move with it** because their coordinates are local to their parent item!

```mermaid
flowchart TD
    MDI["MDIViewPage (FreeCAD MDI Tab Window)"] --> QGV["QGVPage (QGraphicsView: Camera / Zoom / Pan)"]
    MDI --> QGS["QGSPage (QGraphicsScene: The 2D World)"]
    QGV -.->|"Visualizes"| QGS

    QGS --> Tmpl["QGISVGTemplate (The Paper & Title Block)"]
    QGS --> QGIVP["QGIViewPart (A Projected 3D Part View)"]
    QGS --> QGIVS["QGIViewSection (A Section View)"]

    subgraph QGIViewPart_Children ["Children inside QGIViewPart (Local Coordinates)"]
        Border["QGCustomBorder & QGICaption (View Frame & Label)"]
        Face["QGIFace (Closed Hatched Region)"]
        Edge["QGIEdge (Visible / Hidden / Cosmetic Line or Curve)"]
        Vert["QGIVertex (Clickable Point Dot)"]
        CMark["QGICMark (Circular Arc Center Crosshair '+')"]
    end

    QGIVP --> Border
    QGIVP --> Face
    QGIVP --> Edge
    QGIVP --> Vert
    QGIVP --> CMark

    subgraph Attached_Views ["Child QGIViews Parented to QGIViewPart"]
        Dim["QGIViewDimension -> QGIDimLines + QGIDatumLabel + QGIArrow"]
        Bal["QGIViewBalloon -> QGIDimLines + QGCustomLabel + QGIArrow"]
        Lead["QGILeaderLine -> QGEPath + QGIArrow + QGIRichAnno"]
    end

    QGIVP --> Dim
    QGIVP --> Bal
    QGIVP --> Lead
```

> [!IMPORTANT]
> **Notice that `QGraphicsItem` does NOT inherit from `QObject` by default!**
> To keep `QGraphicsItem` ultra-lightweight (since a drawing can have 50,000 `QGIEdge` and `QGIVertex` items), Qt made `QGraphicsItem` a standalone base class without `QObject` overhead.
> - Container views like [`QGIView`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIView.h#L92) use multiple inheritance (`class QGIView : public QObject, public QGraphicsItemGroup`) because there are only a few views per page and they need signals/slots.
> - Leaf primitives like [`QGIPrimPath`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.h#L45) (`QGIEdge`, `QGIVertex`, `QGIFace`) inherit *only* from `QGraphicsPathItem` (a subclass of `QGraphicsItem`).

---

## 2.4 Coordinates, Scaling (`Rez`), Y-Axis Inversion, and Z-Ordering

If you remember only one section of Phase 2 while coding your three features, **make it this one**. Almost every visual bug written by a new TechDraw contributor comes from mixing up `App` coordinates and `Gui` (`Qt`) coordinates.

---

### 2.4.1 The Two Coordinate Systems: `App` (Cartesian Millimeters) vs `Gui` (Qt Scene Units)

There are **two fundamental differences** between geometry in `src/Mod/TechDraw/App/` and graphics in `src/Mod/TechDraw/Gui/`:

#### Difference 1: Resolution Scaling (`Rez::guiX` and `Rez::appX`)
In Qt's `QGraphicsScene`, drawing lines with fractional widths like `0.18 mm` at coordinate `(1.5, 2.3)` can suffer from sub-pixel antialiasing/rounding quirks if 1 scene unit = 1 millimeter.
Therefore, TechDraw multiplies all millimeter coordinates by a **Resolution Factor** (default `10.0`, meaning **1 scene unit = 0.1 mm**, or **10 scene units = 1 mm**) using the static helper class [`TechDrawGui::Rez`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Rez.h):

- **`Rez::guiX(mmValue)`**: Multiplies by `10.0` (`App` millimeters $\rightarrow$ `Gui` Qt scene units).
  - Works on `double`, `Base::Vector3d`, `Base::Vector2d`, and `QPointF`!
- **`Rez::appX(sceneValue)`**: Divides by `10.0` (`Gui` Qt scene units $\rightarrow$ `App` millimeters).
  - Always use `Rez::appX(...)` before saving a dragged `QGraphicsItem` position back into an `App::PropertyDistance` (`X`, `Y`)!

#### Difference 2: The Y-Axis Direction (`+Y` is UP in `App`, `+Y` is DOWN in `Qt`!)
- In **3D CAD / Cartesian Math (`App` properties like `DrawView::X`, `DrawView::Y`)**:
  - $+X$ points **Right** ($\rightarrow$)
  - $+Y$ points **UP** ($\uparrow$)
- In **2D Computer Graphics (`Qt` `QGraphicsScene` & `QPainter`)**:
  - $+X$ points **Right** ($\rightarrow$)
  - $+Y$ points **DOWN** ($\downarrow$)

```text
   App (Mathematical / Property Editor)         Gui (Qt QGraphicsScene / QGIItems)
              +Y (Up)                                  (0,0) --------> +X (Right)
               ^                                         |
               |                                         |
               |                                         |
   (0,0) ------+------> +X (Right)                       v
                                                        +Y (Down)
```

#### Wait—where does the Y-axis flip happen in TechDraw?
1. **For View Positions on the Page (`DrawView::X` and `DrawView::Y`)**:
   - In `DrawView`, `(X, Y)` is measured in millimeters from the bottom-left corner of the page, with $+Y$ pointing **UP**.
   - When `QGIView::updatePositionFromFeatureXY()` positions the `QGIView` on the `QGSPage`, it converts `Y` to `-Rez::guiX(Y)` (and `QGIView::getY()` returns `y() * -1`!).
2. **For Projected 2D Geometry inside `DrawViewPart` (`BaseGeom`, `Vertex`)**:
   - When OpenCASCADE projects a 3D shape in `DrawViewPart`, [`GeometryObject`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/GeometryObject.h) stores the projected 2D curves already inverted for display (or uses [`DrawUtil::invertY(pt)`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawUtil.h), which simply negates the Y coordinate: `(x, -y)`), and `DrawViewPart::getScale()` scales them!
   - Whenever you convert a user-entered 2D vector (like a Cosmetic Vertex `(x, y)` typed into a Task Panel where the user thinks $+Y$ is Up) into internal geometry, you call `DrawUtil::invertY(...)`!

> [!CAUTION]
> **Sanity Check Rule**:
> Whenever you write code in `TechDraw`:
> 1. Ask: *"Is this variable in **App millimeters** or **Gui Rez units**?"* (Never add a `mm` number to a `Rez::guiX` number without converting!)
> 2. Ask: *"Is this variable in **View-Local coordinates** (relative to the center of `QGIViewPart`, scaled by `view->getScale()`, or unscaled) or **Page/Scene coordinates**?"*
> 3. In Qt, you can always convert between an item's local coordinates and parent/scene coordinates using built-in `QGraphicsItem` methods:
>    - `item->mapToScene(localPt)` / `item->mapFromScene(scenePt)`
>    - `item->mapToParent(localPt)` / `item->mapFromParent(parentPt)`

---

### 2.4.2 Z-Ordering on a 2D Drawing (`ZVALUE.h` & `setZValue`)

In a 2D scene, if a black `QGIEdge` line, a filled `QGIFace` polygon, and a red `QGIVertex` dot all overlap at the exact same `(x, y)` coordinate, **which one gets drawn on top, and which one receives your mouse click?**

In Qt, every `QGraphicsItem` has a `zValue()` (`item->setZValue(double z)`). Higher Z-values are painted **on top of** lower Z-values among sibling items, and receive mouse hover/click events first!

TechDraw centralizes all standard Z-layers in [`src/Mod/TechDraw/Gui/ZVALUE.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ZVALUE.h):

```cpp
namespace ZVALUE {
    const int BACKGROUND = -999999;
    const int TEMPLATE = -1000;
    const int SVGTEMPLATE = -500;
    //border/label const int border = 0;
    const int FACE = 10;          // Lowest inside a View: faces sit at the bottom
    const int HATCH = 30;         // Hatch lines sit on top of faces
    const int SECTIONFACE = 40;
    const int SECTIONHATCH = 41;
    const int HIGHLIGHT = 50;     // Detail view highlight ring
    const int HIDEDGE = 60;       // Dashed hidden edges sit below visible edges
    const int EDGE = 70;          // Solid visible & cosmetic edges sit above hidden edges
    const int VERTEX = 80;        // Vertex dots sit above edges so you can always click corners!
    const int SECTIONLINE = 90;
    const int MATTING = 100;
    const int DIMENSION = 110;    // Dimensions sit above view geometry
    const int BALLOON = 120;
    const int ANNOTATION = 120;
    const int TRACKER = 125;      // Interactive rubber-band picker sits above everything
    const int VIEWCAPTION = 150;
    const int LOCK = 200;         // Padlock icon at the very top
}
```
Look at why `VERTEX (80) > EDGE (70) > HIDEDGE (60) > HATCH (30) > FACE (10)`:
If `VERTEX` were lower than `EDGE`, you would never be able to click a corner vertex with your mouse because the two edges meeting at that corner would intercept the mouse click!

---

## 2.5 Custom `QGraphicsItem`s: Painting, Hit-Testing, Selection & RTTI

When you create or modify a visual element in TechDraw (like a break line `QGIBreakLine`, a centerline `QGICenterLine`, a section line `QGISectionLine`, an arrow `QGIArrow`, or a vertex `QGIVertex`), how does Qt draw it and interact with it?

---

### 2.5.1 The Three Sacred Virtual Methods of `QGraphicsItem`

Every `QGraphicsItem` in Qt relies on three virtual functions:

#### 1. `QRectF boundingRect() const override`
- **What it does**: Returns the outer rectangular box (in the item's local coordinates) that completely encloses everything this item paints, **including half the width of the `QPen` stroke**.
- **Why Qt cares**: Qt uses `boundingRect()` to decide whether your item is visible on screen and which pixels on the monitor need to be erased/redrawn when your item moves or changes color.
- **The Golden Rule of `boundingRect()`**:
  If you write a custom `QGraphicsItem` that overrides `boundingRect()` directly, and your code changes the item's size or geometry, **you MUST call `prepareGeometryChange()` right before changing the geometry!**
  *(Note: If your class inherits from `QGraphicsPathItem` or `QGIPrimPath` and you update its geometry by calling `setPath(painterPath)`, Qt's `setPath()` automatically calls `prepareGeometryChange()` for you!)*

#### 2. `QPainterPath shape() const override`
- **What it does**: Returns the exact geometric outline used for **mouse hit-testing** (hovering and clicking).
- **Why this is huge in TechDraw**:
  Imagine a diagonal line from `(0, 0)` to `(100, 100)` with a thin line width of `0.5` units:
  - Its `boundingRect()` is a huge `100 x 100` square. If Qt used `boundingRect()` for mouse clicks, clicking anywhere in the empty white space of that `100 x 100` square would select the diagonal line!
  - On the other hand, if Qt only hit-tested the `0.5`-unit-thin mathematical line, a human user would need sniper-level mouse precision to click an edge!
  - Look at how [`QGIEdge::shape()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIEdge.cpp#L93-L100) solves this using `QPainterPathStroker`:
    ```cpp
    QPainterPath QGIEdge::shape() const
    {
        QPainterPath outline;
        QPainterPathStroker stroker;
        stroker.setWidth(this->m_edgeFuzz); // Fat invisible hit-test tube around the thin edge!
        outline = stroker.createStroke(path());
        return outline;
    }
    ```
    `QGIEdge` strokes its path with a wider invisible width (`m_edgeFuzz`) inside `shape()`, while painting only the crisp thin line inside `paint()`! That is why edges in TechDraw feel easy to click even when they are hair-thin on screen.

#### 3. `void paint(QPainter* painter, const QStyleOptionGraphicsItem* option, QWidget* widget) override`
- **What it does**: Called by Qt whenever the item needs to be drawn on the screen, into an SVG file, or onto a PDF page.
- **What tools does `QPainter` use?**
  - **`QPen`**: Controls the **outline/stroke** (`setColor(QColor)`, `setWidthF(double)`, `setStyle(Qt::SolidLine / Qt::DashLine / Qt::DashDotLine)`, `setCapStyle(Qt::RoundCap / Qt::FlatCap)`).
  - **`QBrush`**: Controls the **interior fill** (`setColor(QColor)`, `setStyle(Qt::NoBrush / Qt::SolidPattern)`).
  - **`QPainterPath`**: A vector path builder that can chain together lines, arcs, rectangles, ellipses, and curves:
    ```cpp
    QPainterPath path;
    path.moveTo(0.0, 0.0);
    path.lineTo(100.0, 0.0);
    path.arcTo(rect, startAngleDeg, sweepAngleDeg);
    setPath(path); // If inheriting from QGraphicsPathItem / QGIPrimPath!
    ```

---

### 2.5.2 Dissecting `QGIPrimPath` — TechDraw's Workhorse Graphics Primitive

In TechDraw, you almost never inherit directly from raw `QGraphicsItem` for lines, shapes, or symbols. Instead, TechDraw provides [`TechDrawGui::QGIPrimPath`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.h) (which inherits from `QGraphicsPathItem`).

Look at all the classes in `src/Mod/TechDraw/Gui/` that inherit from `QGIPrimPath`:
- [`QGIEdge`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIEdge.h) (all projected and cosmetic edges)
- [`QGIVertex`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIVertex.h) (all selectable vertex dots)
- [`QGIFace`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIFace.h) (all selectable 2D faces)
- [`QGIArrow`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIArrow.h) (dimension and leader arrowheads)
- [`QGIDimLines`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIDimLines.h) (extension and dimension lines)
- [`QGEPath`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGEPath.h) (editable polyline path for leader lines)

**What does `QGIPrimPath` give you for free?**
Open [`QGIPrimPath.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.cpp#L48-L126) and look at what it automates:
1. **Hover Preselection (`hoverEnterEvent` / `hoverLeaveEvent`)**:
   - Enables `setAcceptHoverEvents(true)`.
   - When the mouse enters the shape (and it isn't already selected), it automatically calls `setPrettyPre()`, which changes `m_pen` and `m_brush` to the user's Preselection Color (yellow by default) and triggers a repaint!
   - When the mouse leaves, it calls `setPrettyNormal()` to restore the normal color.
2. **Click Selection (`itemChange(ItemSelectedHasChanged, ...)`)**:
   - Enables `setFlag(QGraphicsItem::ItemIsSelectable, true)`.
   - When the user clicks the item, Qt calls `itemChange(ItemSelectedHasChanged, value)`. `QGIPrimPath` intercepts this and calls `setPrettySel()`, changing the item's color to the Selection Color (green by default)!
3. **Suppressing Qt's Ugly Default Dashed Selection Box**:
   - Look at [`QGIPrimPath::paint`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.cpp#L289-L297):
     ```cpp
     void QGIPrimPath::paint ( QPainter * painter, const QStyleOptionGraphicsItem * option, QWidget * widget) {
         QStyleOptionGraphicsItem myOption(*option);
         myOption.state &= ~QStyle::State_Selected; // <-- Strips State_Selected flag!

         setPen(m_pen);
         setBrush(m_brush);

         QGraphicsPathItem::paint (painter, &myOption, widget);
     }
     ```
   - Why does it bitwise-clear `QStyle::State_Selected` before calling `QGraphicsPathItem::paint`? Because Qt's built-in `QGraphicsPathItem::paint` draws a black dashed bounding box around any item whose `option->state` has `State_Selected`! By stripping that bit and setting `m_pen` to `m_colSel`, TechDraw highlights the actual curve in green instead of drawing a ugly rectangle around it!

---

### 2.5.3 What About Decorations That Should NOT Be Selectable as Sub-Elements? (`QGIDecoration`)

Not every graphic inside a view is a selectable `Edge` or `Vertex`. What about:
- Section line arrows and cutting plane lines ([`QGISectionLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGISectionLine.h))
- Center lines created by view properties ([`QGICenterLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGICenterLine.h))
- Break lines in a Broken View ([`QGIBreakLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIBreakLine.h))
- Detail highlight circles ([`QGIHighlight`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIHighlight.h))

All of those inherit from [`TechDrawGui::QGIDecoration`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIDecoration.h) (a `QGraphicsItemGroup` subclass for composite non-selectable or custom-handled decorations).

---

### 2.5.4 Custom Qt Item RTTI (`QGIUserTypes.h` and `qgraphicsitem_cast`)

When a user clicks on the `QGSPage` canvas, Qt gives you a generic `QGraphicsItem*` pointer under the mouse cursor. How do you check if that `QGraphicsItem*` is a `QGIEdge*`, a `QGIVertex*`, or a `QGIViewBalloon*`?

Qt has a fast, built-in cast specifically for `QGraphicsItem` subclasses called `qgraphicsitem_cast<T*>(item)`.
For `qgraphicsitem_cast` to work on a custom `QGI*` class, you must do **two things**:

1. **Add an enum entry to [`src/Mod/TechDraw/Gui/QGIUserTypes.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIUserTypes.h#L37-L90)**:
   ```cpp
   namespace TechDrawGui {
   struct UserType {
   enum : int {
       QGCustomBorder = QGraphicsItem::UserType, // 65536
       ...
       QGIBreakLine,
       ...
       QGIMyNewItem // <-- Add your new QGI class here!
   };
   };
   }
   ```
2. **Declare `enum {Type = UserType::QGIMyNewItem};` and override `type()` in your class header** (just like [`QGIView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIView.h#L98-L99) and [`QGIPrimPath.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.h#L51-L53)):
   ```cpp
   enum {Type = UserType::QGIMyNewItem};
   int type() const override { return Type; }
   ```

> [!WARNING]
> **Subtle Caveat of `qgraphicsitem_cast<T*>` vs `dynamic_cast<T*>`**:
> Qt's `qgraphicsitem_cast<T*>(item)` checks for an **exact match** (`item->type() == T::Type`)! It does **NOT** check inheritance hierarchies!
> - If `item` is a `QGIViewPart` (`Type = UserType::QGIViewPart`), then `qgraphicsitem_cast<QGIViewPart*>(item)` returns a valid pointer, **but `qgraphicsitem_cast<QGIView*>(item)` returns `nullptr`** because `UserType::QGIViewPart != UserType::QGIView`!
> - Therefore:
>   - Use `qgraphicsitem_cast<ExactLeafType*>(item)` (or `switch (item->type())`) when checking for an exact leaf class (`QGIEdge`, `QGIVertex`, `QGICMark`).
>   - Use **`dynamic_cast<BaseType*>(item)`** whenever you want to check if an item is *any* subclass of `QGIView` or `QGIPrimPath`!

---

*End of Phase 2. Phase 3 will dive deep into **The TechDraw `App` Layer — Pages, Views, Geometry, and the 3D-to-2D OpenCASCADE Projection Pipeline**.*


---

# Phase 3: The TechDraw `App` Layer — Pages, Views, Geometry & 3D-to-2D Projection

Now that you understand FreeCAD's core property/recompute model (Phase 1) and Qt's 2D graphics engine (Phase 2), we are ready to dissect `src/Mod/TechDraw/App/`—the mathematical and data brain of the TechDraw workbench.

---

## 3.1 Complete Class Inheritance Map of `src/Mod/TechDraw/App/`

Almost every document object in TechDraw inherits from one of three base classes under `App::DocumentObject`:
1. **`TechDraw::DrawPage`** — The container representing a drawing sheet.
2. **`TechDraw::DrawTemplate`** — The paper border and title block inside a `DrawPage`.
3. **`TechDraw::DrawView`** — The universal base class for **anything placed on a `DrawPage`** (part views, section views, dimensions, balloons, annotations, spreadsheets, images, symbols, weld symbols, leader lines).
   *(Exception: `DrawHatch`, `DrawGeomHatch`, and `DrawTile` inherit directly from `App::DocumentObject` because they attach to a parent view or weld symbol rather than sitting directly on a `DrawPage`'s `Views` list).*

```mermaid
classDiagram
    class DocumentObject {
        <<App::DocumentObject>>
    }

    class DrawPage {
        +PropertyLinkList Views
        +PropertyLink Template
        +PropertyFloatConstraint Scale
        +PropertyEnumeration ProjectionType
    }

    class DrawTemplate {
        +PropertyLength Width
        +PropertyLength Height
        +PropertyMap EditableTexts
    }
    class DrawSVGTemplate {
        +PropertyFileIncluded PageResult
        +PropertyFile Template
    }
    class DrawParametricTemplate

    class DrawView {
        +PropertyDistance X
        +PropertyDistance Y
        +PropertyFloatConstraint Scale
        +PropertyEnumeration ScaleType
        +PropertyAngle Rotation
        +PropertyString Caption
    }

    class CosmeticExtension {
        <<App::DocumentObjectExtension>>
        +PropertyCosmeticVertexList CosmeticVertexes
        +PropertyCosmeticEdgeList CosmeticEdges
        +PropertyCenterLineList CenterLines
        +PropertyGeomFormatList GeomFormats
    }

    class DrawViewPart {
        +PropertyLinkList Source
        +PropertyVector Direction
        +PropertyVector XDirection
        +GeometryObjectPtr geometryObject
    }

    class DrawViewSection {
        +PropertyLink BaseView
        +PropertyVector SectionNormal
        +PropertyVector SectionOrigin
    }
    class DrawComplexSection {
        +PropertyLink CuttingToolWireObject
        +PropertyEnumeration ProjectionStrategy
    }
    class DrawViewDetail {
        +PropertyLink BaseView
        +PropertyVector AnchorPoint
        +PropertyFloat Radius
    }
    class DrawProjGroupItem {
        +PropertyEnumeration Type
    }
    class DrawBrokenView {
        +PropertyLinkList Breaks
        +PropertyLength Gap
    }

    class DrawViewCollection {
        +PropertyLinkList Views
    }
    class DrawProjGroup {
        +PropertyLink Anchor
        +PropertyBool AutoDistribute
    }
    class DrawViewClip {
        +PropertyLength Width
        +PropertyLength Height
    }

    class DrawViewDimension
    class DrawViewDimExtent
    class LandmarkDimension
    class DrawViewBalloon
    class DrawLeaderLine
    class DrawRichAnno
    class DrawViewAnnotation
    class DrawViewSymbol
    class DrawViewSpreadsheet
    class DrawViewImage
    class DrawWeldSymbol

    DocumentObject <|-- DrawPage
    DocumentObject <|-- DrawTemplate
    DrawTemplate <|-- DrawSVGTemplate
    DrawTemplate <|-- DrawParametricTemplate

    DocumentObject <|-- DrawView
    DrawView <|-- DrawViewPart
    CosmeticExtension <|-- DrawViewPart

    DrawViewPart <|-- DrawViewSection
    DrawViewSection <|-- DrawComplexSection
    DrawViewPart <|-- DrawViewDetail
    DrawViewPart <|-- DrawProjGroupItem
    DrawViewPart <|-- DrawBrokenView

    DrawView <|-- DrawViewCollection
    DrawViewCollection <|-- DrawProjGroup
    DrawView <|-- DrawViewClip

    DrawView <|-- DrawViewDimension
    DrawViewDimension <|-- DrawViewDimExtent
    DrawViewDimension <|-- LandmarkDimension
    DrawView <|-- DrawViewBalloon
    DrawView <|-- DrawLeaderLine
    DrawView <|-- DrawRichAnno
    DrawView <|-- DrawViewAnnotation
    DrawView <|-- DrawViewSymbol
    DrawViewSymbol <|-- DrawViewSpreadsheet
    DrawViewSymbol <|-- DrawViewArch
    DrawViewSymbol <|-- DrawViewDraft
    DrawView <|-- DrawViewImage
    DrawView <|-- DrawWeldSymbol
```

---

## 3.2 `DrawPage` and `DrawTemplate` — The Drawing Sheet

### 3.2.1 [`TechDraw::DrawPage`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawPage.h)
A `DrawPage` is the top-level container in the Model Tree.
- **`Views` (`App::PropertyLinkList`)**: Holds pointers to every `DrawView` belonging to this page.
  - To add a view to a page in C++, you never manipulate the `Views` property list raw—you call **`page->addView(myDrawView)`** ([`DrawPage.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawPage.cpp)), which appends `myDrawView` to `Views` and sets initial scale/position!
  - Conversely, from any `DrawView*`, you can find the page it lives on by calling **`view->findParentPage()`** ([`DrawView.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawView.h#L92)), which searches the document's back-links (`getInList()`) for a `DrawPage`.
- **`Template` (`App::PropertyLink`)**: Points to the page's `DrawTemplate` (almost always a `DrawSVGTemplate`).
- **`Scale` (`App::PropertyFloatConstraint`)**: The page-wide default scale (e.g., `1.0`, `0.5`). Any child `DrawView` whose `ScaleType` is `"Page"` automatically copies `page->Scale.getValue()`!
- **`ProjectionType` (`App::PropertyEnumeration`)**: `0` = `"First Angle"` (European ISO standard), `1` = `"Third Angle"` (US ASME standard).
- **`KeepUpdated` (`App::PropertyBool`)**: When `false`, TechDraw skips expensive 3D HLR recomputes on this page so the user can edit heavy 3D models without lag.

### 3.2.2 [`TechDraw::DrawTemplate`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawTemplate.h) & [`DrawSVGTemplate`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawSVGTemplate.h)
- **`DrawSVGTemplate`** loads a standard `.svg` drawing sheet template (e.g., `A4_LandscapeTD.svg`) into `Template` (`App::PropertyFile`) and copies it into the `.FCStd` archive via `PageResult` (`App::PropertyFileIncluded`).
- How do green clickable text fields in the title block work?
  - In the SVG XML file, editable `<text>` elements have the attribute `freecad:editable="AuthorName"`.
  - `DrawSVGTemplate` parses the SVG using [`XMLQuery`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/XMLQuery.h), extracts all `freecad:editable` tags, and populates **`EditableTexts` (`App::PropertyMap`)**—a `std::map<std::string, std::string>` mapping field names to values!

---

## 3.3 `DrawViewPart` & The 3D-to-2D OpenCASCADE Projection Pipeline

[`TechDraw::DrawViewPart`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.h) (`DVP` in comments throughout the codebase) is the most important class in `src/Mod/TechDraw/App/`. Every 3D projection view (`DrawViewPart`, `DrawViewSection`, `DrawComplexSection`, `DrawViewDetail`, `DrawProjGroupItem`, `DrawBrokenView`) is a `DrawViewPart`!

Notice its class declaration in [`DrawViewPart.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.h#L109-L111):
```cpp
class TechDrawExport DrawViewPart: public DrawView, public CosmeticExtension
{
    PROPERTY_HEADER_WITH_EXTENSIONS(TechDraw::DrawViewPart);
```
Because it inherits from both `DrawView` and `CosmeticExtension`, it uses `PROPERTY_HEADER_WITH_EXTENSIONS` (and `PROPERTY_SOURCE_WITH_EXTENSIONS` in `DrawViewPart.cpp`).

Let's trace **step-by-step** what happens when `DrawViewPart::execute()` transforms a 3D CAD solid into 2D edges, vertices, and faces!

```mermaid
flowchart TD
    A["1. DrawViewPart::execute()\nCalls getSourceShape() via ShapeExtractor"] --> B["2. makeGeometryForShape(shape)\nFinds 3D centroid, centers shape at (0,0,0),\nscales by getScale(), rotates by Rotation"]
    B --> C["3. buildGeometryObject(shape, viewAxis)\nCreates GeometryObject"]
    C --> D{"CoarseView or Headless?"}
    D -->|"Yes"| E["Runs HLR synchronously\n(HLRBRep_PolyAlgo or HLRBRep_Algo)"]
    D -->|"No (GUI + Exact)"| F["Spawns Worker Thread #1 via QtConcurrent::run\ngo->projectShape(shape, viewAxis)"]
    E --> G["4. onHlrFinished()\nPopulates edgeGeom (BaseGeomPtr) & vertexGeom (VertexPtr)\nCalculates 2D BoundingBox"]
    F -->|"m_hlrWatcher finished"| G
    G --> H["5. postHlrTasks()\n• Injects CosmeticVertexes & CosmeticEdges into GeometryObject\n• Recomputes Balloons\n• Calls requestPaint() (First paint: edges appear!)"]
    H --> I{"handleFaces() enabled?"}
    I -->|"Yes"| J["6. Spawns Worker Thread #2: extractFaces()\nEdgeWalker builds closed 2D Face wires from visible edges"]
    J -->|"m_faceWatcher finished"| K["7. onFacesFinished() -> postFaceExtractionTasks()\n• Injects CenterLines (which may depend on Faces)\n• Recomputes Dimensions\n• Calls requestPaint() (Second paint: faces & dims appear!)"]
```

Let's examine each stage of this pipeline in detail so you know where every piece of geometry comes from.

---

### Stage 1: Extracting the 3D `TopoDS_Shape` ([`ShapeExtractor`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/ShapeExtractor.h))
A user can set `DrawViewPart::Source` (`PropertyLinkList`) or `XSource` (`PropertyXLinkList` for external linked files) to almost anything in FreeCAD: a `PartDesign::Body`, a `Part::Feature`, an `App::Part` assembly container, a `Draft` wire, or even a 3D point (`Part::Vertex`).
- [`ShapeExtractor::getShapes(links)`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/ShapeExtractor.h) traverses those links, extracts their OpenCASCADE `TopoDS_Shape`s, and combines them into a single `TopoDS_Compound`.

---

### Stage 2: Projection Coordinate System (`Direction` & `XDirection`), Centering, and Scaling
How does TechDraw know *which angle* to look at the 3D object from?
Every `DrawViewPart` has two 3D vector properties:
- **`Direction` (`App::PropertyVector`)**: The vector pointing **from the 3D object toward the viewer's eye** (i.e. the normal of the projection plane). For a standard Front view, `Direction = (0, -1, 0)`.
- **`XDirection` (`App::PropertyVector`)**: The 3D vector that should point horizontally to the **Right ($+X$)** on the 2D drawing paper!
  - *Important rule from [`DrawViewPart.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.h#L195)*: In your C++ code, always call `dvp->getXDirection()` rather than `dvp->XDirection.getValue()`, because `getXDirection()` handles legacy fallback math if `XDirection` was not explicitly set.

From `Direction` and `XDirection`, `dvp->getProjectionCS()` builds an OpenCASCADE right-handed coordinate system (`gp_Ax2`).
Then [`DrawViewPart::makeGeometryForShape`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.cpp#L314-L329):
1. Computes the 3D centroid of the shape (`m_saveCentroid`) and shifts the shape so its centroid sits at `(0, 0, 0)` (`m_saveShape`).
2. Calls `scaleAndRotate()`, which scales the 3D shape by `getScale()` and rotates it around the view axis by `Rotation`.

> [!NOTE]
> **Why does `DrawViewPart` center the 3D shape at `(0, 0, 0)` before projecting?**
> Suppose your 3D part in the 3D viewport is located 50 meters away from the global origin at `(50000, 20000, 10000)`. If TechDraw projected it without centering, your 2D view's local geometry would be 50 meters away from the center of the `QGIViewPart` on the paper!
> By shifting `m_saveCentroid` to `(0, 0, 0)` first, `(0, 0)` in `DrawViewPart`'s 2D coordinate space is **always the projected 3D centroid of the part**!
> And if you ever have a 3D point `pt3d` in global model space (like an AnchorPoint or a 3D vertex) and want to know where it lands in the 2D view's coordinates, you simply call:
> ```cpp
> Base::Vector3d pt2d = dvp->projectPoint(pt3d - dvp->getOriginalCentroid());
> ```

---

### Stage 3: OpenCASCADE HLR (`GeometryObject::projectShape`) and Multi-Threading
Next, [`DrawViewPart::buildGeometryObject`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.cpp#L349-L390) creates a [`TechDraw::GeometryObject`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/GeometryObject.h) and runs OpenCASCADE's **Hidden Line Removal (HLR)** algorithm:
- If `CoarseView == false`: Uses `HLRBRep_Algo` + `HLRBRep_HLRToShape` (exact analytical curves: true circles, ellipses, B-splines). Because exact HLR on complex CAD assemblies can take several seconds, when the GUI is up (`DrawUtil::isGuiUp()`), TechDraw runs `go->projectShape(shape, viewAxis)` in a **background worker thread** using `QtConcurrent::run` and watches it with `QFutureWatcher<void> m_hlrWatcher`!
- If `CoarseView == true`: Uses `HLRBRep_PolyAlgo` (fast polygonal mesh approximation, produces polyline segments).

OpenCASCADE's `HLRBRep_HLRToShape` splits the projected 2D edges into **10 buckets** (5 edge categories $\times$ Visible / Hidden), stored directly inside [`GeometryObject`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/GeometryObject.h#L135-L145):

| Edge Category (`EdgeClass`) | What It Represents in 3D CAD | Visible Bucket | Hidden Bucket | Controlled by `DrawViewPart` Property |
| :--- | :--- | :--- | :--- | :--- |
| **`HARD`** | Sharp crease/corner edges between faces | `visHard` | `hidHard` | Always visible / `HardHidden` |
| **`OUTLINE`** | Silhouette outer boundary of curved surfaces (e.g. sides of a cylinder) | `visOutline` | `hidOutline` | Always visible / `HardHidden` |
| **`SMOOTH`** | Tangent transitions between smooth surfaces (e.g. where a fillet meets a flat face) | `visSmooth` | `hidSmooth` | `SmoothVisible` / `SmoothHidden` |
| **`SEAM`** | Parametric Periodicity seams on closed surfaces (e.g. longitudinal seam on a cylinder/sphere) | `visSeam` | `hidSeam` | `SeamVisible` / `SeamHidden` |
| **`UVISO`** | $U$/$V$ isoparametric grid lines on curved surfaces | `visIso` | `hidIso` | `IsoVisible` / `IsoHidden` (`IsoCount`) |

---

### Stage 4: Converting OCC Edges into TechDraw's `BaseGeom` Hierarchy ([`Geometry.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Geometry.h))

Once OpenCASCADE produces those `TopoDS_Shape` compounds of 2D projected edges, `GeometryObject::extractGeometry()` iterates through every `TopoDS_Edge`, flips its Y coordinate (`invertY`) so it matches Qt's $+Y$-down convention, and passes it to **`BaseGeom::baseFactory(TopoDS_Edge)`** ([`Geometry.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Geometry.h#L133)).

`BaseGeom::baseFactory` inspects the mathematical curve type of the `TopoDS_Edge` using OpenCASCADE's `BRepAdaptor_Curve` and wraps it into one of TechDraw's polymorphic 2D geometry classes:

```mermaid
classDiagram
    class Tag {
        +boost::uuids::uuid tag
        +getTagAsString() string
    }
    class BaseGeom {
        +GeomType geomType
        +EdgeClass classOfEdge
        +bool hlrVisible
        +bool reversed
        +bool cosmetic
        +SourceType m_source
        +int m_sourceIndex
        +string cosmeticTag
        +TopoDS_Edge occEdge
        +getStartPoint() Vector3d
        +getEndPoint() Vector3d
        +getMidPoint() Vector3d
        +minDist(Vector3d) double
        +nearPoint(Vector3d) Vector3d
        +intersection(BaseGeomPtr) vector~Vector3d~
    }
    class Circle {
        +Vector3d center
        +double radius
    }
    class AOC {
        <<ArcOfCircle>>
        +Vector3d startPnt
        +Vector3d endPnt
        +Vector3d midPnt
        +double startAngle
        +double endAngle
        +bool cw
    }
    class Ellipse {
        +Vector3d center
        +double minor
        +double major
        +double angle
    }
    class AOE {
        <<ArcOfEllipse>>
    }
    class BezierSegment {
        +int poles
        +vector~Vector3d~ pnts
    }
    class BSpline {
        +vector~BezierSegment~ segments
        +isLine() bool
        +isCircle() bool
    }
    class Generic {
        +vector~Vector3d~ points
    }

    Tag <|-- BaseGeom
    BaseGeom <|-- Circle
    Circle <|-- AOC
    BaseGeom <|-- Ellipse
    Ellipse <|-- AOE
    BaseGeom <|-- BezierSegment
    BaseGeom <|-- BSpline
    BaseGeom <|-- Generic
```

Look at the three main geometry vectors stored inside `GeometryObject` and exposed by `DrawViewPart`:

1. **Edges (`dvp->getEdgeGeometry()` $\rightarrow$ `std::vector<BaseGeomPtr>`)**:
   - Indexed `0, 1, 2, ...` which corresponds directly to sub-element names **`"Edge0"`, `"Edge1"`, `"Edge2"`**!
   - You can look up `"Edge5"` by calling `dvp->getEdge("Edge5")` or `dvp->getGeomByIndex(5)`!
   - Notice `BaseGeom::source()` (`SourceType` in [`Geometry.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Geometry.h#L80-L84)):
     - `SourceType::GEOMETRY` — came from 3D HLR projection.
     - `SourceType::COSMETICEDGE` — came from a `CosmeticEdge` added in `postHlrTasks()`.
     - `SourceType::CENTERLINE` — came from a `CenterLine` added in `postFaceExtractionTasks()`.
     - **Why is this unification brilliant?** Because once `postHlrTasks()` and `postFaceExtractionTasks()` append cosmetic edges and centerlines into `geometryObject`'s `edgeGeom` vector, they become normal `BaseGeomPtr` entries (`"Edge12"`, `"Edge13"`)! That means the Dimension tool (`DrawViewDimension`) and the Qt renderer (`QGIViewPart`) can treat projected 3D edges, cosmetic lines, and centerlines identically!

2. **Vertices (`dvp->getVertexGeometry()` $\rightarrow$ `std::vector<TechDraw::VertexPtr>`)**:
   - Each [`TechDraw::Vertex`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Geometry.h#L368) stores a 2D point `Base::Vector3d pnt` (`pnt.x`, `pnt.y`, `0.0`).
   - Indexed `0, 1, 2, ...` which corresponds directly to **`"Vertex0"`, `"Vertex1"`, `"Vertex2"`**!
   - Includes both endpoints of projected 3D edges AND `CosmeticVertex` points injected during `postHlrTasks()`!

3. **Faces (`dvp->getFaceGeometry()` $\rightarrow$ `std::vector<TechDraw::FacePtr>`)**:
   - Wait: OpenCASCADE's HLR algorithm *only* outputs 2D curves (edges)—it does **not** output 2D faces!
   - So how does TechDraw get `"Face0"`, `"Face1"`, `"Face2"` so you can click inside a closed region and apply a Hatch pattern?
   - In **`DrawViewPart::extractFaces()`** ([`DrawViewPart.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.cpp#L503)), TechDraw takes all visible projected edges (`getVisibleFaceEdges()`), splits any intersecting edges at their intersection points ([`DrawProjectSplit`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawProjectSplit.h)), and feeds them into the planar graph traversal algorithm in [`EdgeWalker`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/EdgeWalker.h) (or the newer face finder) to discover all minimal closed 2D wire loops (`TechDraw::Wire` $\rightarrow$ `TechDraw::Face`)!

---

## 3.4 Specialized `DrawViewPart` Subclasses

Once you understand `DrawViewPart`, understanding every other view class in `src/Mod/TechDraw/App/` is easy because they all inherit from `DrawViewPart` and simply pre-process the 3D `TopoDS_Shape` before handing it to `DrawViewPart`'s HLR pipeline!

| Class | Parent Class | How It Customizes `DrawViewPart` |
| :--- | :--- | :--- |
| **[`DrawViewSection`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewSection.h)** | `DrawViewPart` | Links to a `BaseView` (`PropertyLink`), defines a cutting plane via `SectionOrigin` and `SectionNormal`, builds a 3D half-space cutting box (`makeCuttingTool`), performs an OpenCASCADE boolean cut (`BRepAlgoAPI_Cut`) in a worker thread (`makeSectionCut`), extracts the flat cut cross-section faces (`sectionFaces`) so they can be hatched, and passes the remaining 3D half-solid to `partExec()`! |
| **[`DrawComplexSection`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawComplexSection.h)** | `DrawViewSection` | Extends `DrawViewSection` to cut along a multi-segment polyline/sketch profile (`CuttingToolWireObject`) instead of a single flat plane! Supports `"Offset"` (stepped section) and `"Aligned"` (revolved/unfolded section where angled cut segments are rotated into the projection plane and stitched together!). |
| **[`DrawViewDetail`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewDetail.h)** | `DrawViewPart` | Links to a `BaseView`, takes a 3D `AnchorPoint` and a 2D `Radius`, extrudes a 3D cylinder (or box) along the view direction at `AnchorPoint`, performs a 3D boolean intersection (`BRepAlgoAPI_Common`) in a worker thread (`makeDetailShape`) to cookie-cut only the local region inside `Radius`, and projects that cut piece at a larger magnifying `Scale`! Also notifies `BaseView` (`getDetailRefs()`) to draw a `QGIHighlight` circle on the base view! |
| **[`DrawBrokenView`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawBrokenView.h)** | `DrawViewPart` | Takes elongated 3D parts and a list of `Breaks` (sketches or pairs of edges defining regions to cut out). In `execute()`, `breakShape()` slices out the middle section(s) of the 3D shape, `compressShape()` translates the remaining pieces closer together separated by `Gap`, and then hands the compressed 3D compound to `DrawViewPart::partExec()`! Also provides `mapPoint3dToView()` so 3D dimensions still measure the *unbroken* true length! |
| **[`DrawProjGroupItem`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawProjGroupItem.h)** | `DrawViewPart` | One of the up to 10 orthographic/isometric views (`"Front"`, `"Top"`, `"Right"`, `"Bottom"`, `"Left"`, `"Rear"`, `"FrontTopLeft"`, etc.) inside a `DrawProjGroup`. Its `X`, `Y`, `Scale`, and `Direction` are managed by its parent `DrawProjGroup`. |

---

## 3.5 Container Views & Non-3D Views (`DrawProjGroup`, `DrawViewClip`, `DrawViewSymbol`, etc.)

What about views on a page that are *containers* or *2D-only objects*?

1. **[`DrawViewCollection`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewCollection.h) & [`DrawProjGroup`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawProjGroup.h)**:
   - `DrawViewCollection` inherits from `DrawView` and holds a `Views` (`App::PropertyLinkList`) of child views.
   - `DrawProjGroup` inherits from `DrawViewCollection`. It holds an `Anchor` view (the central `"Front"` `DrawProjGroupItem`) and up to 9 secondary `DrawProjGroupItem`s.
   - When `AutoDistribute` is `true`, `DrawProjGroup` calculates the bounding boxes of all active `DrawProjGroupItem`s and automatically positions them around the `Anchor` using First-Angle or Third-Angle layout rules with `spacingX` and `spacingY`!
2. **[`DrawViewClip`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewClip.h)**:
   - A rectangular clipping window (`Width`, `Height`) on a `DrawPage` that holds child `Views` (`PropertyLinkList`) and clips their visible region on the page so only the portion inside the rectangle is shown.
3. **[`DrawViewSymbol`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewSymbol.h) (and its subclasses `DrawViewSpreadsheet`, `DrawViewDraft`, `DrawViewArch`)**:
   - Holds raw SVG markup in its `Symbol` (`App::PropertyString`) property!
   - Why do `DrawViewSpreadsheet`, `DrawViewDraft`, and `DrawViewArch` inherit from `DrawViewSymbol`? Because during `execute()`, `DrawViewSpreadsheet` reads cells from a `Spreadsheet::Sheet` and generates an SVG table string into `Symbol`; `DrawViewDraft` and `DrawViewArch` ask the Python `Draft`/`BIM` workbenches to render their objects to an SVG string and store it in `Symbol`!
4. **[`DrawViewImage`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewImage.h)**:
   - Displays a raster bitmap image (`.png`, `.jpg`) cropped to `Width` and `Height`.

---

*End of Phase 3. Phase 4 will dive into **Dimensions, Annotations, Cosmetics, and Extensions (`DrawViewDimension`, `DrawLeaderLine`, `DrawViewBalloon`, `CosmeticExtension`, `Tag`, and Hatches)**.*


---

# Phase 4: Dimensions, Annotations, Cosmetics & Extensions

In Phase 3, we saw how `DrawViewPart` projects a 3D shape into 2D `BaseGeom` edges, `Vertex` points, and closed `Face` loops.
In a real engineering drawing, however, raw projected outlines are only half the story. An engineer needs to add:
1. **Dimensions** (`DrawViewDimension`, `DrawViewDimExtent`)
2. **Annotations, Leaders, Balloons & Weld Symbols** (`DrawLeaderLine`, `DrawViewBalloon`, `DrawRichAnno`, `DrawWeldSymbol`)
3. **Cosmetic Geometry & Line Formatting** (`CosmeticVertex`, `CosmeticEdge`, `CenterLine`, `GeomFormat`)
4. **Cross-Hatches** (`DrawHatch`, `DrawGeomHatch`)

Let's dissect how each of these four subsystems is architected in `src/Mod/TechDraw/App/`.

---

## 4.1 The Dimension Subsystem (`DrawViewDimension` & Helpers)

Open [`DrawViewDimension.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewDimension.h). Even though a Dimension is visually drawn *on top of* a `DrawViewPart`, in the `App` layer **`DrawViewDimension` is a sibling `DrawView` on the `DrawPage`** (`class DrawViewDimension : public TechDraw::DrawView`).

### 4.1.1 How a Dimension Links to Geometry: `References2D` vs `References3D`

How does a `DrawViewDimension` know *which* edges or vertices of *which* `DrawViewPart` it is measuring?
It uses two **`App::PropertyLinkSubList`** properties ([`DrawViewDimension.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewDimension.h#L79-L80)):

1. **`References2D` (`App::PropertyLinkSubList`)**:
   - Stores a link to the parent `DrawViewPart` **plus** a `std::vector<std::string>` of 2D sub-element names from that view's `GeometryObject`!
   - Examples:
     - Single edge length/radius/diameter: `Object = View`, `SubValues = {"Edge4"}`
     - Distance between two vertices: `Object = View`, `SubValues = {"Vertex0", "Vertex7"}`
     - Angle or distance between two edges: `Object = View`, `SubValues = {"Edge1", "Edge5"}`
     - Face area dimension: `Object = View`, `SubValues = {"Face2"}`
   - In C++, TechDraw wraps each `(DocumentObject*, subName)` pair in a helper class called **`ReferenceEntry`** (`using ReferenceVector = std::vector<ReferenceEntry>;` defined in [`DimensionReferences.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionReferences.h)).

2. **`References3D` (`App::PropertyLinkSubList`)** & **`MeasureType` (`"Projected"` vs `"True"`)**:
   - Why would a 2D drawing dimension ever need `References3D` (pointing directly to the 3D `Part::Feature` edges/vertices)?
   - Suppose you create an **Isometric View** of a 100 mm cube. Because the cube is tilted toward the camera in an isometric projection, the 2D projected length of that 100 mm edge on the paper is foreshortened to $\approx 81.65\text{ mm}$!
   - If `MeasureType` is `"Projected"`, `DrawViewDimension` measures the 2D `BaseGeom` in `References2D`.
   - If `MeasureType` is `"True"` (or `References3D` is populated), `DrawViewDimension` queries the actual 3D OpenCASCADE geometry (`Measure::Measurement`) to display the true 3D `100.00 mm` length!

---

### 4.1.2 How `DrawViewDimension::execute()` Computes Dimension Geometry

When `DrawViewDimension::execute()` runs, it does **not** draw arrows or extension lines itself (remember: `App` doesn't know how to paint!). Instead, it calculates the exact **characteristic 2D points** of the measurement and stores them in helper structs defined in [`DimensionGeometry.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionGeometry.h) so that `QGIViewDimension` (in `Gui/`) can later draw the dimension lines and arrows:

```mermaid
flowchart LR
    Refs["References2D\n(e.g. 'Vertex0', 'Vertex1'\nor 'Edge3')"] --> RefType["Determine RefType\n(twoVertex, oneEdge,\ntwoEdge, vertexEdge, oneFace)"]
    RefType --> Calc["Compute 2D Measurement Points\nin DrawViewDimension::execute()"]
    Calc --> Linear["Linear (Distance / DistanceX / DistanceY)\nStores m_linearPoints (pointPair)"]
    Calc --> Arc["Radial (Radius / Diameter)\nStores m_arcPoints (arcPoints)"]
    Calc --> Angle["Angular (Angle / Angle3Pt)\nStores m_anglePoints (anglePoints)"]
    Calc --> Area["Area (oneFace)\nStores m_areaPoint (areaPoint)"]
    Linear & Arc & Angle & Area --> Paint["requestPaint() -> QGIViewDimension\ndraws QGIDimLines + QGIArrow + QGIDatumLabel"]
```

Let's look at the four helper classes that keep `DrawViewDimension` modular:
- **[`DimensionReferences.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionReferences.h)**: Encapsulates `ReferenceEntry` (`getObject()`, `getSubName()`, `getGeometry()`, `asTopoShape()`).
- **[`DimensionGeometry.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionGeometry.h)**: Defines `pointPair` (start/end 2D points of linear dims), `arcPoints` (center, arc contact points, radius), `anglePoints` (vertex apex and two ray endpoints), and `areaPoint` (face area and centroid).
- **[`DimensionFormatter.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionFormatter.h)**: Formats the numeric value from `getDimValue()` using `FormatSpec` (e.g., `"⌀%.2f"`, `"R%g"`), `OverTolerance`, `UnderTolerance`, and multi-unit schemas (like Architectural feet-and-inches).
- **[`DimensionAutoCorrect.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DimensionAutoCorrect.h) & [`GeometryMatcher.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/GeometryMatcher.h)**:
  - **What problem does `DimensionAutoCorrect` solve?**
    Remember that `References2D` references edges by their index in `edgeGeom` (e.g., `"Edge5"`). If the user goes back to PartDesign, adds a fillet to the 3D model, and comes back to TechDraw, OpenCASCADE's HLR algorithm might output the edges in a slightly different order—so what used to be `"Edge5"` is now `"Edge8"`!
  - To prevent dimensions from jumping to the wrong edge, `DrawViewDimension` saves a copy of the referenced `TopoShape` inside `SavedGeometry` (`Part::PropertyTopoShapeList`). During `execute()`, if `"Edge5"` no longer matches `SavedGeometry`, `DimensionAutoCorrect` uses `GeometryMatcher` to search all edges in the updated `DrawViewPart` for the one whose position and shape match `SavedGeometry`, and automatically updates `References2D` to `"Edge8"`!

### 4.1.3 [`DrawViewDimExtent`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewDimExtent.h)
Inherits from `DrawViewDimension`. Instead of measuring between two specific vertices, an Extent Dimension takes a list of edges (or the whole view), finds the outermost minimum and maximum bounding coordinates along X or Y (via [`DrawDimHelper`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawDimHelper.h)), injects two temporary **Cosmetic Vertices** (`CosmeticVertex`) at those extreme points, and measures between them!

---

## 4.2 Annotations, Leaders, Balloons & Weld Symbols

All four of these features inherit from `TechDraw::DrawView`, meaning each one is a full `App::DocumentObject` that appears in the Model Tree View:

### 1. [`DrawLeaderLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawLeaderLine.h)
A multi-segment polyline with an arrowhead (or other symbol) at its start/end, attached to a parent view.
- **`LeaderParent` (`App::PropertyLink`)**: Points to the `DrawView` this leader is attached to. Notice it overrides `getOwnerProperty()` to return `&LeaderParent` so the Tree View nests the LeaderLine underneath its parent view!
- **`WayPoints` (`App::PropertyVectorList`)**: A `std::vector<Base::Vector3d>` of 2D points defining the vertices of the polyline relative to the attach point (`X`, `Y`) on `LeaderParent`.
- **`StartSymbol` / `EndSymbol` (`App::PropertyEnumeration`)**: Arrowhead types (`FILLED_ARROW`, `OPEN_ARROW`, `DOT`, `OPEN_CIRCLE`, `FORK`, `FILLED_TRIANGLE`, `NONE`—defined in [`ArrowPropEnum.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/ArrowPropEnum.h)).
- **`AutoHorizontal` (`App::PropertyBool`)**: Automatically forces the last segment of the leader line to be horizontal (`horizLastSegment`).

### 2. [`DrawViewBalloon`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewBalloon.h)
A callout bubble (circle, triangle, hexagon, box, etc.) connected by a leader line and a short horizontal "kink" to a point on a part view.
- **`SourceView` (`App::PropertyLink`)**: The parent `DrawView` the balloon is attached to.
- **Two Coordinate Pairs on a Balloon (`OriginX`/`OriginY` vs `X`/`Y`)**:
  - `OriginX` and `OriginY` (`App::PropertyDistance`): Where the **arrow tip** touches the part (in `SourceView` coordinates).
  - `X` and `Y` (inherited from `DrawView`): Where the **center of the text bubble** sits!
- **`BubbleShape` (`App::PropertyEnumeration`)**: `"Circular"`, `"None"`, `"Triangle"`, `"Inspection"`, `"Hexagon"`, `"Square"`, `"Rectangle"`, `"Line"` (defined in [`BalloonPropEnum.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/BalloonPropEnum.h)).
- **`KinkLength` (`App::PropertyDistance`)**: Length of the short horizontal shelf between the angled leader line and the bubble.

### 3. [`DrawViewAnnotation`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewAnnotation.h) vs [`DrawRichAnno`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawRichAnno.h)
- **`DrawViewAnnotation`**: Simple plain-text block on a page (`Text` is `App::PropertyStringList`, font, size, color).
- **`DrawRichAnno`**: Rich-text HTML annotation block (`AnnoText` stores HTML generated by `mrichtextedit`). Can either sit freely on the page OR attach to a `DrawLeaderLine` via `AnnoParent` (`App::PropertyLink`)!

### 4. [`DrawWeldSymbol`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawWeldSymbol.h) and [`DrawTileWeld`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawTileWeld.h)
An ISO/AWS welding symbol placed on a `DrawLeaderLine`:
- `DrawWeldSymbol` links to its `Leader` (`App::PropertyLink`) and stores global weld attributes (`AllAround`, `FieldWeld`, `AlternatingWeld`, `TailText`).
- Where are the individual weld symbols (fillet triangle, V-groove, bevel) above and below the reference line stored?
- They are stored in **child `DrawTileWeld` objects** (which inherit from [`DrawTile`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawTile.h) $\leftarrow$ `App::DocumentObject`) whose `TileParent` links to the `DrawWeldSymbol`! Each `DrawTileWeld` has `TileRow` (`0` = arrow side, `-1` = other side), `TileColumn`, `SymbolFile` (`.svg`), `LeftText`, `RightText`, and `CenterText`.

---

## 4.3 The Cosmetic & Extension Architecture (Crucial for 2D Geometry Tools!)

Suppose a user wants to add 20 **Cosmetic Vertices** (helper points for dimensioning), 10 **Cosmetic Lines/Circles**, and 15 **Centerlines** to a `DrawViewPart`, or change the color and dash style of `"Edge7"`.

If every single cosmetic vertex, cosmetic line, and centerline were an `App::DocumentObject`, the user's FreeCAD Model Tree View would be flooded with hundreds of tiny vertex and line objects!

To keep the Model Tree clean while still saving everything to disk and supporting Undo/Redo, TechDraw uses **FreeCAD Extensions + `Base::Persistence` List Properties**. Understanding this pattern is essential if any of your features touch 2D points, lines, circles, centerlines, or edge formatting.

```mermaid
classDiagram
    class DrawViewPart {
        +GeometryObjectPtr geometryObject
        +postHlrTasks()
        +postFaceExtractionTasks()
    }
    class CosmeticExtension {
        <<App::DocumentObjectExtension>>
        +PropertyCosmeticVertexList CosmeticVertexes
        +PropertyCosmeticEdgeList CosmeticEdges
        +PropertyCenterLineList CenterLines
        +PropertyGeomFormatList GeomFormats
        +addCosmeticVertex(pos) string
        +addCosmeticEdge(start, end) string
        +addCenterLine(start, end) string
        +addGeomFormat(gf) string
    }
    class Persistence {
        <<Base::Persistence>>
        +Save(Writer)
        +Restore(XMLReader)
    }
    class Tag {
        <<TechDraw::Tag>>
        +boost::uuids::uuid tag
        +getTagAsString() string
    }
    class CosmeticVertex {
        +Vector3d permaPoint
        +int linkGeom
        +LineFormat m_format
    }
    class CosmeticEdge {
        +Vector3d permaStart
        +Vector3d permaEnd
        +BaseGeomPtr m_geometry
        +LineFormat m_format
    }
    class CenterLine {
        +Mode m_mode
        +Type m_type
        +vector~string~ m_faces
        +vector~string~ m_edges
        +vector~string~ m_verts
        +BaseGeomPtr m_geometry
        +LineFormat m_format
    }
    class GeomFormat {
        +int m_geomIndex
        +LineFormat m_format
    }

    CosmeticExtension <|-- DrawViewPart
    CosmeticExtension *-- CosmeticVertex : "CosmeticVertexes list"
    CosmeticExtension *-- CosmeticEdge : "CosmeticEdges list"
    CosmeticExtension *-- CenterLine : "CenterLines list"
    CosmeticExtension *-- GeomFormat : "GeomFormats list"

    Persistence <|-- CosmeticVertex
    Tag <|-- CosmeticVertex
    Persistence <|-- CosmeticEdge
    Tag <|-- CosmeticEdge
    Persistence <|-- CenterLine
    Tag <|-- CenterLine
    Persistence <|-- GeomFormat
    Tag <|-- GeomFormat
```

---

### 4.3.1 How `Base::Persistence` + `TechDraw::Tag` Works

Look at [`CosmeticVertex.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CosmeticVertex.h), [`Cosmetic.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Cosmetic.h), and [`CenterLine.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CenterLine.h).
None of them inherit from `App::DocumentObject`. Instead, they inherit from:
1. **[`Base::Persistence`](file:///home/mohamed/FreeCAD/src/Base/Persistence.h)**: A lightweight FreeCAD base class for objects that know how to serialize themselves to/from XML via `Save(Base::Writer&)` and `Restore(Base::XMLReader&)`.
2. **[`TechDraw::Tag`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Tag.h)**: Generates a globally unique UUID string (e.g., `"a8098c1a-f86e-11da-bd1a-00112444be1e"`) via `getTagAsString()` when the object is constructed!

Why do cosmetic items need a UUID `Tag`?
Because as we saw earlier, `"Edge12"` or `"Vertex8"` is just an integer index inside `GeometryObject::edgeGeom` or `vertexGeom`, which gets wiped and rebuilt every time `DrawViewPart::execute()` runs!
By giving every `CosmeticVertex`, `CosmeticEdge`, and `CenterLine` a permanent UUID `Tag`:
- When you call `dvp->addCosmeticVertex(pos)` or `dvp->addCosmeticEdge(start, end)`, **it returns the UUID `tag` string**!
- When `DrawViewPart::postHlrTasks()` injects each `CosmeticVertex` into `geometryObject->vertexGeom` (say, at index `8`, making it `"Vertex8"`), it stamps that `TechDraw::Vertex` with `cosmeticTag = tag` and sets `cv->linkGeom = 8`.
- So you can always translate back and forth between the selection name (`"Vertex8"` / `"Edge12"`) and the persistent object (`dvp->getCosmeticVertexBySelection("Vertex8")` or `dvp->getCosmeticVertex(tag)`)!

---

### 4.3.2 Canonical Coordinates (`permaPoint`, `permaStart`, `permaEnd`)

Here is a super important detail in [`CosmeticVertex`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CosmeticVertex.h) and [`CosmeticEdge`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Cosmetic.h):
Suppose a `DrawViewPart` currently has `Scale = 2.0` and `Rotation = 45°`. If you create a cosmetic vertex or cosmetic line on that view, what happens later if the user changes `Scale` from `2.0` to `5.0`?
If the cosmetic vertex stored its coordinates already multiplied by `2.0`, changing the view's scale to `5.0` would leave the cosmetic vertex in the wrong place!

Therefore, cosmetic objects always store **Canonical Coordinates** (unscaled `Scale = 1.0`, unrotated `Rotation = 0.0`, relative to the view's center):
- In **`CosmeticVertex`**: `permaPoint` stores the unscaled, unrotated 2D position. When `DrawViewPart::addCosmeticVertexesToGeom()` runs during `postHlrTasks()`, it calls `cv->scaledAndRotated(dvp->getScale(), dvp->Rotation.getValue())` to place the vertex at the right scaled/rotated spot in `GeometryObject`!
- In **`CosmeticEdge`**: `m_geometry` (`BaseGeomPtr`—which can be a line, a `Circle` from `TaskCosmeticCircle`, or an `AOC` arc!) is stored unscaled in canonical coordinates, and `ce->scaledAndRotatedGeometry(scale, rotDegrees)` produces the scaled `BaseGeomPtr` that gets added to `GeometryObject::edgeGeom`!
- In **`CenterLine`**: Can be created in three `Type`s ([`CenterLine.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CenterLine.h#L53-L58)):
  - `CenterLine::Type::FACE`: Centerline of one or more `m_faces` (`"Face0"`).
  - `CenterLine::Type::EDGE`: Bisector midline between two `m_edges` (`"Edge1"`, `"Edge2"`).
  - `CenterLine::Type::VERTEX`: Bisector midline between two `m_verts` (`"Vertex0"`, `"Vertex3"`).
  In all three cases, `CenterLine` stores the names of the faces/edges/vertices plus `m_mode` (`VERTICAL`, `HORIZONTAL`, `ALIGNED`), `m_hShift`, `m_vShift`, `m_rotate`, `m_extendBy`, and `m_format` (`LineFormat`), and recalculates its `BaseGeomPtr` dynamically inside `DrawViewPart::addCenterLinesToGeom()` during `postFaceExtractionTasks()`!

---

### 4.3.3 How `GeomFormat` Customizes Real 3D Projected Edges

Wait: a `CosmeticEdge` or `CenterLine` owns its own `LineFormat m_format` (style, width, color, visibility). What if the user double-clicks a **normal 3D projected edge** (like `"Edge5"`) to open [`TaskLineDecor`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskLineDecor.h) and changes `"Edge5"` to be red and dashed?
Since `"Edge5"` is regenerated from scratch by OpenCASCADE HLR on every recompute, where is `"Edge5"`'s custom red/dashed formatting stored?
In **`CosmeticExtension::GeomFormats` (`PropertyGeomFormatList`)**!
- Each [`TechDraw::GeomFormat`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Cosmetic.h#L92-L121) stores `int m_geomIndex` (e.g., `5` for `"Edge5"`) and `LineFormat m_format` (defined in [`LineFormat.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/LineFormat.h)).
- When `QGIViewPart` draws `"Edge5"` on screen, it checks `dvp->getGeomFormatBySelection(5)`. If a `GeomFormat` exists for index `5`, `QGIViewPart` overrides `"Edge5"`'s default pen color, width, dash pattern, and visibility with `gf->m_format`!

> [!IMPORTANT]
> **How to Modify a `Property*List` on `CosmeticExtension` So Undo/Redo Works**:
> Because `CosmeticVertexes`, `CosmeticEdges`, `CenterLines`, and `GeomFormats` are `App::PropertyLists` of pointers, if you only mutate a field *inside* an existing `CenterLine*` pointer without telling the `PropertyCenterLineList` property that it changed, FreeCAD's `onChanged()` and Undo/Redo system won't know the property was modified!
> Always use the helper methods on [`CosmeticExtension`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CosmeticExtension.h) (such as `dvp->addCenterLine(...)`, `dvp->removeCenterLine(...)`, or `CenterLines.setValues(...)`) which properly call `aboutToSetValue()` / `hasSetValue()` on the property!

---

## 4.4 Cross-Hatches (`DrawHatch` vs `DrawGeomHatch`)

When a user selects a closed face (e.g. `"Face0"`) inside a `DrawViewPart` and clicks one of the Hatch buttons on the toolbar, TechDraw creates a child `App::DocumentObject` linked to that view and face via `Source` (`App::PropertyLinkSub`, where `Object = View` and `SubValues = {"Face0"}`):

1. **[`TechDraw::DrawHatch`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawHatch.h)** (SVG / Bitmap Pattern Hatch):
   - Uses an `.svg` or bitmap image file (`HatchPattern`).
   - In `Gui/`, `QGIFace` tiles the SVG or bitmap inside the closed `QPainterPath` boundary of `"Face0"`.
2. **[`TechDraw::DrawGeomHatch`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawGeomHatch.h)** (Geometric Vector Line Hatch):
   - Uses standard AutoCAD `.pat` hatch definition files (`FilePattern`, `NamePattern`, e.g., `"ANSI31"` diagonal lines).
   - In `App/`, [`HatchLine.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/HatchLine.cpp) parses the `.pat` mathematical line family specifications (`PATLineSpec`), generates infinite parallel lines across the bounding box of `"Face0"`, and uses OpenCASCADE 2D curve-face intersection (`getTrimmedLines`) to clip every hatch line segment precisely to the boundary of `"Face0"`!
   - In `Gui/`, [`PATPathMaker`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/PATPathMaker.h) converts those clipped `LineSet` segments (including dash patterns!) into `QGraphicsPathItem`s parented to the `QGIFace`.

---

*End of Phase 4. Phase 5 will connect everything we learned in `App` to `Gui`: **The TechDraw `Gui` Layer — `MDIViewPage`, `ViewProvider`s, `QGSPage`, and Inside `QGIViewPart::draw()`**.*


---

# Phase 5: The TechDraw `Gui` Layer — `ViewProvider`s, `QGSPage`, and the `QGI*` Scene Graph

In Phases 3 and 4, we explored `src/Mod/TechDraw/App/`. Now let's cross the bridge into `src/Mod/TechDraw/Gui/` and trace how `App` objects become interactive, selectable, draggable 2D graphics on the user's screen.

---

## 5.1 The Four-Pillar Bridge (`DrawView` $\leftrightarrow$ `ViewProvider` $\leftrightarrow$ `QGSPage` $\leftrightarrow$ `QGIView`)

In TechDraw, every visible feature on a drawing page is represented by a **trio of paired classes** (plus the `QGSPage` scene that hosts them):

| Pillar 1: `App` Feature (`src/Mod/TechDraw/App/`) | Pillar 2: `Gui` ViewProvider (`src/Mod/TechDraw/Gui/`) | Pillar 3: Qt Graphics Item (`src/Mod/TechDraw/Gui/`) | Created by `QGSPage::attachView()` via: |
| :--- | :--- | :--- | :--- |
| `DrawPage` | `ViewProviderPage` | *(Owns `QGSPage` & `MDIViewPage`)* | *(Top-level page)* |
| `DrawSVGTemplate` | `ViewProviderTemplate` | `QGISVGTemplate` | `QGSPage::setPageTemplate()` |
| `DrawView` | `ViewProviderDrawingView` | `QGIView` | `QGSPage::addDrawView()` |
| `DrawViewPart` / `DrawViewDetail` / `DrawBrokenView` | `ViewProviderViewPart` | `QGIViewPart` | `QGSPage::addViewPart()` |
| `DrawViewSection` / `DrawComplexSection` | `ViewProviderViewSection` | `QGIViewSection` | `QGSPage::addViewSection()` |
| `DrawProjGroup` | `ViewProviderProjGroup` | `QGIProjGroup` | `QGSPage::addProjectionGroup()` |
| `DrawProjGroupItem` | `ViewProviderProjGroupItem` | `QGIViewPart` | `QGSPage::addViewPart()` |
| `DrawViewDimension` / `DrawViewDimExtent` | `ViewProviderDimension` | `QGIViewDimension` | `QGSPage::addViewDimension()` |
| `DrawViewBalloon` | `ViewProviderBalloon` | `QGIViewBalloon` | `QGSPage::addViewBalloon()` |
| `DrawLeaderLine` | `ViewProviderLeader` | `QGILeaderLine` | `QGSPage::addViewLeader()` |
| `DrawRichAnno` | `ViewProviderRichAnno` | `QGIRichAnno` | `QGSPage::addRichAnno()` |
| `DrawViewAnnotation` | `ViewProviderAnnotation` | `QGIViewAnnotation` | `QGSPage::addAnnotation()` |
| `DrawWeldSymbol` | `ViewProviderWeld` | `QGIWeldSymbol` | `QGSPage::addWeldSymbol()` |
| `DrawTileWeld` | `ViewProviderTile` | `QGITile` | *(Created inside `QGIWeldSymbol`)* |
| `DrawViewSymbol` / `Draft` / `Arch` | `ViewProviderSymbol` / `Draft` / `Arch` | `QGIViewSymbol` | `QGSPage::addDrawViewSymbol()` |
| `DrawViewSpreadsheet` | `ViewProviderSpreadsheet` | `QGIViewSpreadsheet` | `QGSPage::addDrawViewSpreadsheet()` |
| `DrawViewClip` | `ViewProviderViewClip` | `QGIViewClip` | `QGSPage::addDrawViewClip()` |
| `DrawViewImage` | `ViewProviderImage` | `QGIViewImage` | `QGSPage::addDrawViewImage()` |

---

### 5.1.1 How a New View Gets Created and Added to the Qt Scene

Look at [`QGSPage::attachView(App::DocumentObject* obj)`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.cpp#L365-L426):
When you call `page->addView(newView)` in `App`:
1. `DrawPage::Views` (`PropertyLinkList`) changes, which triggers `ViewProviderPage::updateData(&Views)`.
2. `ViewProviderPage` tells its `QGSPage` (`m_qgsPage`) to attach any new views via `QGSPage::attachView(obj)`.
3. `QGSPage::attachView(obj)` uses `freecad_cast` to check what kind of `DrawView` `obj` is, instantiates the matching `QGIView*` subclass (e.g., `new QGIViewPart`), links it to `obj` (`qview->setViewPartFeature(partFeat)`), adds it to the `QGraphicsScene` (`addItemToScene(qview)`), and positions it (`qview->updatePositionFromFeatureXY()`).

> [!WARNING]
> **Critical Lesson from [`QGSPage.cpp` lines 373–419](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.cpp#L373-L419)**:
> Notice that `QGSPage::attachView` is an `if / else if` chain using `freecad_cast`!
> - **Order matters in `QGSPage::attachView()`!** Because `DrawViewSection` inherits from `DrawViewPart`, `freecad_cast<DrawViewSection*>(obj)` **must** come *before* `freecad_cast<DrawViewPart*>(obj)`! Similarly, `DrawViewSpreadsheet` **must** come *before* `DrawViewSymbol`!
> - If you ever create a brand-new `DrawView` subclass that has its own custom `QGIView` subclass, **you must add an `else if` branch to `QGSPage::attachView()` BEFORE its base class!**

---

### 5.1.2 How `ViewProvider` Bridges `App` and `QGIView`

What is the job of [`TechDrawGui::ViewProviderDrawingView`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ViewProviderDrawingView.h) and its subclasses (like [`ViewProviderViewPart`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ViewProviderViewPart.h))?

1. **Represents the Object in FreeCAD's Model Tree View**:
   - Provides the Tree View icon (`sPixmap = "TechDraw_TreeView"`).
   - Tells the Tree View which children belong "underneath" this item via `claimChildren()` (for example, `ViewProviderViewPart::claimChildren()` claims all Dimensions, Balloons, Hatches, and LeaderLines pointing to that `DrawViewPart` so they nest neatly under the view in the Model Tree!).
   - Handles double-clicking the object in the Model Tree (`doubleClicked()` $\rightarrow$ `setEdit()`) and right-click context menu items (`setupContextMenu()`).

2. **Stores Visual-Only Properties ("View" Tab in the Property Editor)**:
   - While `DrawViewPart` (`App`) stores `Scale` and `Direction` ("Data" tab), `ViewProviderViewPart` (`Gui`) stores `LineWidth`, `HiddenWidth`, `IsoWidth`, `ArcCenterMarks`, `CenterScale`, `ShowSectionLine`, `HorizCenterLine`, `VertCenterLine`, `FaceColor`, and `FaceTransparency` ("View" tab)!

3. **Listens to `App` Signals and Updates the `QGIView`**:
   - Look at [`ViewProviderDrawingView::attach()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ViewProviderDrawingView.cpp#L83-L107):
     ```cpp
     auto bnd = std::bind(&ViewProviderDrawingView::onGuiRepaint, this, sp::_1);
     connectGuiRepaint = feature->signalGuiPaint.connect(bnd);
     ```
   - There are **three ways** a `QGIView` gets told to redraw itself:

```mermaid
flowchart TD
    subgraph Path1 ["Path 1: App Geometry Recomputed"]
        A1["DrawView::execute() / postHlrTasks()\ncalls requestPaint()"] --> A2["Emits fastsignal signalGuiPaint"]
        A2 --> A3["ViewProviderDrawingView::onGuiRepaint()"]
        A3 --> A4["qgiv->updateView(true) -> qgiv->draw()"]
    end

    subgraph Path2 ["Path 2: App Property Changed (e.g. X, Y, Caption)"]
        B1["User changes App Property"] --> B2["ViewProvider::updateData(prop)"]
        B2 --> B3["qgiv->updateView(true)"]
    end

    subgraph Path3 ["Path 3: Gui ViewProvider Property Changed (e.g. LineWidth, Color)"]
        C1["User changes View Tab Property"] --> C2["ViewProvider::onChanged(prop)"]
        C2 --> C3["qgiv->updateView(true)"]
    end
```

---

## 5.2 Inside `QGIViewPart::draw()` — How a View is Built on the Screen

Let's trace [`QGIViewPart.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp#L258-L535), which is where all the 2D geometry inside a `DrawViewPart` is turned into clickable Qt `QGraphicsItem`s!

When `QGIViewPart::draw()` runs, here is the exact sequence:

### Step 1: Wipe Old Child Primitives & Decorations (`drawViewPart()`)
```cpp
prepareGeometryChange();
removePrimitives();  // Deletes old QGIEdge, QGIVertex, QGIFace, QGICMark items
removeDecorations(); // Deletes old QGICenterLine, QGISectionLine, QGIHighlight, QGIBreakLine items
```
Why does it delete and recreate the `QGIEdge` and `QGIVertex` items rather than mutating them in place? Because after a 3D HLR recompute, the number of edges, vertices, and faces can completely change! (Note that child *Views* attached to `QGIViewPart`—such as `QGIViewDimension`, `QGIViewBalloon`, or `QGILeaderLine`—are **not** deleted by `removePrimitives()`, because `removePrimitives()` checks `item->type()` and only removes `QGIEdge`, `QGIVertex`, `QGIFace`, `QGICMark`, etc.!).

### Step 2: `drawAllFaces()` ([`QGIViewPart.cpp` lines 318–406](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp#L318-L406))
- Loops over `dvp->getFaceGeometry()` with index `iFace = 0, 1, 2...`.
- Calls `drawFace(face, iFace)` to create a `new QGIFace(iFace)` at `ZVALUE::FACE` (`10`).
- Checks if `iFace` has a `DrawGeomHatch` (`fGeom`) or `DrawHatch` (`fHatch`) attached to it, and configures the `QGIFace` fill mode (`GeomHatchFill`, `SvgFill`, `BitmapFill`, or `PlainFill`) accordingly.

### Step 3: `drawAllEdges()` ([`QGIViewPart.cpp` lines 408–499](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp#L408-L499))
- Loops over `const TechDraw::BaseGeomPtrVector& geoms = dvp->getEdgeGeometry();` with index `iEdge = 0, 1, 2...`.
- Checks `showThisEdge(*itGeom)` (which filters out hidden edges if `HardHidden` is `false`, or smooth edges if `SmoothVisible` is `false`).
- Creates **`item = new QGIEdge(iEdge)`**, adds it to the `QGIViewPart` group, and converts the mathematical `BaseGeomPtr` curve into a Qt `QPainterPath` using **`PathBuilder::geomToPainterPath(baseGeom, rot)`** ([`PathBuilder.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/PathBuilder.cpp)).
- Applies styling in priority order:
  1. **If `(*itGeom)->getCosmetic()` is `true`**:
     - If `source() == SourceType::COSMETICEDGE`, looks up the `CosmeticEdge` by its UUID tag (`getCosmeticTag()`) and applies its `LineFormat` (`formatGeomFromCosmetic`).
     - If `source() == SourceType::CENTERLINE`, looks up the `CenterLine` by its UUID tag and applies its `LineFormat` (`formatGeomFromCenterLine`).
  2. **Else if `dvp->getGeomFormatBySelection(iEdge)` is non-null**:
     - The user customized this 3D projected edge using `TaskLineDecor`! Applies `gf->m_format` (color, ISO line style via `m_dashedLineGenerator`, width).
  3. **Else (Default 3D Edge Styling)**:
     - If `!(*itGeom)->getHlrVisible()` (hidden line): sets dashed pen, `HiddenWidth`, and `ZVALUE::HIDEDGE` (`60`).
     - If visible: sets solid pen, `LineWidth` (or `HiddenWidth` for smooth tangent edges), and `ZVALUE::EDGE` (`70`).

### Step 4: `drawAllVertexes()` ([`QGIViewPart.cpp` lines 501–535](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp#L501-L535))
- Loops over `const std::vector<TechDraw::VertexPtr>& verts = dvp->getVertexGeometry();` with index `i = 0, 1, 2...`.
- Notice the two kinds of vertices:
  1. **`if ((*vert)->isCenter())`**: This vertex is the center point of a circle or arc! Creates `new QGICMark(i)` (which inherits from `QGIVertex`, so it is still selectable as `"Vertex<i>"`, but draws a `+` crosshair instead of a dot!).
  2. **`else` (Regular or Cosmetic Vertex)**: Creates `new QGIVertex(i)` at `Rez::guiX((*vert)->x()), Rez::guiX((*vert)->y())` with `ZVALUE::VERTEX` (`80`).

### Step 5: View Decorations (`drawAllHighlights()`, `drawBreakLines()`, `drawMatting()`, `drawCenterLines()`, `drawAllSectionLines()`)
After faces, edges, and vertices are drawn, `QGIViewPart::draw()` adds the non-primitive `QGIDecoration` overlays:
- **`drawAllHighlights()`**: For every `DrawViewDetail` whose `BaseView` is this view, draws a `QGIHighlight` circle/square with its reference label (e.g., `"A"`).
- **`drawBreakLines()`**: If this view is a `DrawBrokenView`, draws a pair of `QGIBreakLine` zigzag/straight break lines across each break gap.
- **`drawMatting()`**: If this view is a `DrawViewDetail`, draws the `QGIMatting` circular/square frame around the detail view.
- **`drawCenterLines(true)`**: If the view's `ViewProviderViewPart` has `HorizCenterLine` or `VertCenterLine` set to `true`, draws the view-wide `QGICenterLine` symmetry axes.
- **`drawAllSectionLines()`**: For every `DrawViewSection` or `DrawComplexSection` whose `BaseView` is this view, draws the `QGISectionLine` cutting plane line, change-point ticks, arrowheads, and `"A-A"` section letters!

---

## 5.3 How Clicking an Edge on the Qt Canvas Updates `Gui::Selection()`

Wait: when a user clicks a `QGIEdge` (`iEdge = 5`) inside a `QGIViewPart` (named `"View"`), how does FreeCAD's global `Gui::Selection()` singleton know that the user selected **DocumentObject `"View"`, SubElement `"Edge5"`**?

This happens in [`MDIViewPage.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/MDIViewPage.cpp)!
1. `MDIViewPage` connects `QGSPage::selectionChanged` (a built-in Qt `QGraphicsScene` signal) to `MDIViewPage::sceneSelectionChanged()`.
2. When you click `QGIEdge(5)`, Qt selects that `QGraphicsItem` and emits `QGSPage::selectionChanged`.
3. `MDIViewPage::getSceneSubName(QGraphicsItem* item)` inspects `item->type()`:
   - If `item->type() == UserType::QGIEdge`: casts to `QGIEdge*`, calls `edge->getProjIndex()` (`5`), and formats the string **`"Edge5"`**!
   - If `item->type() == UserType::QGIVertex` or `UserType::QGICMark`: casts to `QGIVertex*`, calls `vert->getProjIndex()` (`3`), and formats **`"Vertex3"`**!
   - If `item->type() == UserType::QGIFace`: casts to `QGIFace*`, calls `face->getProjIndex()` (`0`), and formats **`"Face0"`**!
4. `MDIViewPage` finds the parent `QGIViewPart` (`"View"`) and calls:
   ```cpp
   Gui::Selection().addSelection(docName, "View", "Edge5");
   ```
5. And it works in **reverse** too! Because `MDIViewPage` inherits from `Gui::SelectionObserver`, if you click `"View"` in the Model Tree View (or select `"Edge5"` from Python), `MDIViewPage::onSelectionChanged(msg)` receives the notification and highlights the corresponding `QGIView` / `QGIEdge` in the `QGSPage` scene!

---

## 5.4 Interactive Canvas Tools: `QGTracker` and `TechDrawHandler`

What if your feature requires the user to **click points interactively on the drawing canvas** (for example, clicking waypoints to draw a `DrawLeaderLine`, clicking a point to place a `DrawViewBalloon`, or dragging a rubber-band line/circle)?

TechDraw has two mechanisms for interactive canvas picking:

### Mechanism 1: [`TechDrawGui::QGTracker`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGTracker.h) (Rubber-Band Point / Shape Picker)
Used by `TaskLeaderLine`, `TaskCosVertex`, etc.
- `QGTracker` inherits from `QObject` and `QGIPrimPath`, and sits at `ZVALUE::TRACKER` (`125`, above almost everything else on the page).
- You construct it with a `TrackerMode` (`TrackerMode::Line`, `TrackerMode::Circle`, `TrackerMode::Rectangle`, or `TrackerMode::Point`):
  ```cpp
  m_tracker = new QGTracker(m_scene, QGTracker::TrackerMode::Point);
  connect(m_tracker, &QGTracker::drawingFinished,
          this, &TaskMyFeature::onTrackerFinished);
  ```
- While active, `QGTracker` grabs mouse hover and click events on the scene, draws a live rubber-band line/circle/rectangle/point following the cursor, and when the user finishes picking (double-click, right-click, or single click in `Point` mode), it emits the Qt signal:
  ```cpp
  void drawingFinished(std::vector<QPointF> pts, TechDrawGui::QGIView* qgParent);
  ```
  giving your Task Panel the exact picked scene coordinates `pts` and the `QGIView*` under the cursor!

### Mechanism 2: [`TechDrawGui::TechDrawHandler`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TechDrawHandler.h) (Modal Tool State Machine on `QGVPage`)
Used by tools like Balloon placement (`CommandAnnotate.cpp`) and newer interactive tools.
- Inherits from `Gui::ToolHandler`.
- When activated on `QGVPage` via `vPage->activateHandler(new MyCustomHandler())`, `QGVPage` forwards all `mouseMoveEvent`, `mousePressEvent`, `mouseReleaseEvent`, and `keyPressEvent` calls directly to your `TechDrawHandler` subclass until `deactivate()` or `Escape` (`quit()`) is called!

---

*End of Phase 5. Phase 6 will cover the glue that ties user actions to your code: **Commands, Task Panels, Preferences, Python Bindings, and the CMake Build System**.*


---

# Phase 6: Commands, Task Panels, Preferences, Python Bindings & Build System

Now let's examine how a user's button click on a toolbar or menu triggers your C++ code, opens a Task Panel in the Combo View, reads user preferences, exposes methods to Python, and compiles cleanly via CMake.

---

## 6.1 FreeCAD Commands, Menus, and Toolbars (`Command*.cpp` & `Workbench.cpp`)

In `src/Mod/TechDraw/Gui/`, toolbar/menu commands are organized across 8 files by category:
- [`Command.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Command.cpp) — Pages, Views (`DrawViewPart`), Sections, Complex Sections, Detail Views, Projection Groups, Broken Views, Clip Views, Spreadsheets, Export SVG/DXF.
- [`CommandCreateDims.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandCreateDims.cpp) — Dimension creation commands (`TechDraw_Dimension`, `Length`, `Horizontal`, `Vertical`, `Radius`, `Diameter`, `Angle`, `Extent`, `DimensionRepair`).
- [`CommandAnnotate.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandAnnotate.cpp) — Annotations, LeaderLines, RichText, Cosmetic Vertices (Midpoints, Quadrants), Centerlines (Face, 2-Line, 2-Point), 2-Point Cosmetic Line, Cosmetic Circle, Cosmetic Eraser, Decorate Line, Weld Symbol, Surface Finish.
- [`CommandDecorate.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandDecorate.cpp) — Balloons, Hatches (`DrawHatch`, `DrawGeomHatch`), Images, Symbols, Toggle Frames, Redraw Page.
- [`CommandExtensionDims.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandExtensionDims.cpp) & [`CommandExtensionPack.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandExtensionPack.cpp) — Chain/Coord/Chamfer dimensions, bolt/hole thread cosmetics, parallel/perpendicular cosmetic lines, line extend/shorten.
- [`CommandStack.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandStack.cpp) — View Z-stacking order (`StackTop`, `StackBottom`, `StackUp`, `StackDown`).
- [`CommandAlign.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandAlign.cpp) — Aligning views/dimensions.

---

### 6.1.1 Anatomy of a `Gui::Command` (`DEF_STD_CMD_A`)

Look at [`CmdTechDrawDecorateLine`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandAnnotate.cpp#L1244-L1310) in `CommandAnnotate.cpp`:

```cpp
// 1. Macro that declares class CmdTechDrawDecorateLine : public Gui::Command
//    with virtual methods activated(int iMsg) and isActive(void)
DEF_STD_CMD_A(CmdTechDrawDecorateLine)

// 2. Constructor: sets the internal command name and UI strings/icon
CmdTechDrawDecorateLine::CmdTechDrawDecorateLine()
  : Command("TechDraw_DecorateLine") // <-- Unique internal ID used in Workbench.cpp!
{
    sAppModule      = "TechDraw";
    sGroup          = QT_TR_NOOP("TechDraw");
    sMenuText       = QT_TR_NOOP("Edit Line Appearance");
    sToolTipText    = QT_TR_NOOP("Opens the 'Line decoration' dialog to edit the selected lines");
    sWhatsThis      = "TechDraw_DecorateLine";
    sStatusTip      = sToolTipText;
    sPixmap         = "actions/TechDraw_DecorateLine"; // <-- SVG icon registered in TechDraw.qrc
}

// 3. What happens when the user clicks the button:
void CmdTechDrawDecorateLine::activated(int iMsg)
{
    Q_UNUSED(iMsg);

    // A. Prevent opening a second Task Dialog if one is already open!
    Gui::TaskView::TaskDialog *dlg = Gui::Control().activeDialog();
    if (dlg) {
        QMessageBox::warning(Gui::getMainWindow(), QObject::tr("Task in progress"),
            QObject::tr("Close active task dialog and try again"));
        return;
    }

    // B. Find the active DrawPage (or warn the user if none exists)
    TechDraw::DrawPage* page = DrawGuiUtil::findPage(this);
    if (!page) {
        return;
    }

    // C. Inspect the current selection using getSelection().getSelectionEx()
    std::vector<Gui::SelectionObject> selection = getSelection().getSelectionEx();
    ...
    // D. Either execute the action directly inside openCommand()/commitCommand(),
    //    OR open a Task Dialog in FreeCAD's TaskView panel:
    Gui::Control().showDialog(new TaskDlgLineDecor(baseFeat, edgeNames));
}

// 4. Controls when the toolbar button is enabled (clickable) vs greyed-out!
//    Called frequently by FreeCAD's GUI idle loop—MUST be fast and never pop up dialogs!
bool CmdTechDrawDecorateLine::isActive()
{
    bool havePage = DrawGuiUtil::needPage(this);
    bool haveView = DrawGuiUtil::needView(this);
    return (havePage && haveView);
}
```

> [!TIP]
> **What about Drop-Down (Compounded) Toolbar Buttons (`DEF_STD_CMD_ACL`)?**
> In TechDraw, some toolbar buttons have a little down-arrow next to them that groups several related commands (for example, `CmdTechDrawCenterLineGroup` groups Face Centerline, 2-Line Centerline, and 2-Point Centerline).
> Those use `DEF_STD_CMD_ACL` (which adds `createAction()` and `languageChange()`) and call `Gui::ActionGroup* pcAction = new Gui::ActionGroup(this, Gui::getMainWindow());` to add sub-commands!

---

### 6.1.2 How Selection Parsing Works Inside `activated(int iMsg)`

Almost every command in TechDraw needs to inspect what the user selected before clicking the button. Here are the two standard ways TechDraw commands read the selection:

1. **When you only need whole DocumentObjects of a specific type** (e.g., selecting a `DrawLeaderLine`):
   ```cpp
   std::vector<App::DocumentObject*> leaders =
       getSelection().getObjectsOfType(TechDraw::DrawLeaderLine::getClassTypeId());
   ```
2. **When you need Sub-Elements (`"Edge0"`, `"Vertex2"`, `"Face1"`) inside a `DrawViewPart`**:
   ```cpp
   std::vector<Gui::SelectionObject> selection = getSelection().getSelectionEx();
   for (auto& sel : selection) {
       if (sel.getObject()->isDerivedFrom<TechDraw::DrawViewPart>()) {
           auto* dvp = static_cast<TechDraw::DrawViewPart*>(sel.getObject());
           const std::vector<std::string>& subNames = sel.getSubNames(); // e.g. {"Edge2", "Vertex5"}
           for (const std::string& sub : subNames) {
               std::string geomType = TechDraw::DrawUtil::getGeomTypeFromName(sub); // "Edge", "Vertex", or "Face"
               int idx = TechDraw::DrawUtil::getIndexFromName(sub);                 // 2, 5, ...
           }
       }
   }
   ```
   Also check [`CommandHelpers.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandHelpers.h) and [`DrawGuiUtil.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/DrawGuiUtil.h) before writing custom selection code—functions like `DrawGuiUtil::findPage(this)`, `DrawGuiUtil::needPage(this)`, `DrawGuiUtil::needView(this)`, and `CommandHelpers::firstViewPartInSelection()` already exist!

---

### 6.1.3 Registering a Command in 3 Places

To make a new command appear in FreeCAD:
1. **Instantiate it in `CreateTechDrawCommands*()`** at the bottom of the `Command*.cpp` file ([`CommandAnnotate.cpp` lines 1516–1537](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandAnnotate.cpp#L1516-L1537)):
   ```cpp
   rcCmdMgr.addCommand(new CmdTechDrawMyNewFeature());
   ```
2. **Add its internal string ID to the Menu Bar in [`Workbench::setupMenuBar()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Workbench.cpp#L76-L240)**:
   ```cpp
   *toolcenter << "TechDraw_MyNewFeature";
   ```
3. **Add its internal string ID to a Toolbar in [`Workbench::setupToolBars()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Workbench.cpp#L242-L420)**:
   ```cpp
   *center << "TechDraw_MyNewFeature";
   ```

---

## 6.2 Task Panels (`Task*.ui`, `Task*`, `TaskDlg*`) — Dual-Mode Create & Edit

Let's look closely at [`TaskCosmeticCircle.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskCosmeticCircle.h), which is a textbook example of a modern TechDraw Task Panel.

### 6.2.1 Why Every Task Panel File Defines TWO Classes (`Task*` and `TaskDlg*`)

In every `Task*.h` file, you will see two classes:
1. **`class TaskCosmeticCircle : public QWidget`**:
   - Your actual UI widget containing `std::unique_ptr<Ui_TaskCosmeticCircle> ui;`, all your spinboxes/buttons, your Qt slots (`radiusChanged()`, etc.), and your real `accept()` and `reject()` logic.
2. **`class TaskDlgCosmeticCircle : public Gui::TaskView::TaskDialog`**:
   - A thin FreeCAD wrapper required by `Gui::Control().showDialog(...)`.
   - In its constructor, it creates a `Gui::TaskView::TaskBox` (the collapsible box with an icon and title in FreeCAD's Task tab), puts your `TaskCosmeticCircle* widget` inside that `TaskBox`, and forwards `open()`, `accept()`, and `reject()` calls from FreeCAD's OK/Cancel buttons down to `widget->accept()` and `widget->reject()`!

---

### 6.2.2 The Dual-Constructor Pattern: "Create Mode" vs "Edit Mode"

Look at the two constructors of [`TaskCosmeticCircle`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskCosmeticCircle.h#L58-L61):
```cpp
// Constructor 1: CREATE MODE (called from CommandAnnotate.cpp when creating a new circle)
TaskCosmeticCircle(TechDraw::DrawViewPart* partFeat,
                   std::vector<Base::Vector3d> points, bool is3d);

// Constructor 2: EDIT MODE (called when editing an existing circle named "Edge12")
TaskCosmeticCircle(TechDraw::DrawViewPart* partFeat,
                   std::string circleName);
```
Almost every Task Panel in TechDraw (`TaskLeaderLine`, `TaskRichAnno`, `TaskCenterLine`, `TaskCosmeticCircle`, `TaskDetail`, `TaskSectionView`, `TaskWeldingSymbol`) uses this **Dual-Constructor Pattern** (`bool m_createMode`):

| Lifecycle Event | When `m_createMode == true` (Creating New) | When `m_createMode == false` (Editing Existing) |
| :--- | :--- | :--- |
| **Constructor** | Opens an Undo transaction (`openCommand`), creates the initial object/cosmetic item so the user sees a live preview immediately, and calls `setUiPrimary()` to populate default values. | Saves a backup copy of the existing item (`m_saveCE = m_ce->clone()`) or opens an Undo transaction, and calls `setUiEdit()` to load the existing item's values into the spinboxes! |
| **User changes spinbox** | Updates the newly created object/cosmetic item and calls `m_partFeat->recomputeFeature()` / `requestPaint()` for live preview. | Updates the existing object/cosmetic item and calls `recomputeFeature()` / `requestPaint()` for live preview. |
| **User clicks OK (`accept()`)** | Finalizes properties, calls `Gui::Command::commitCommand()`, and closes the dialog (`Gui::Command::doCommand(Gui::Command::Gui, "Gui.ActiveDocument.resetEdit()")`). | Finalizes changes, commits transaction, and resets edit mode. |
| **User clicks Cancel (`reject()`)** | Calls `Gui::Command::abortCommand()` (or removes the newly created cosmetic tag `m_partFeat->removeCosmeticEdge(m_tag)`), recomputes the parent view so the preview disappears, and resets edit mode! | Restores the backup (`m_saveCE`) or calls `abortCommand()`, recomputes the parent view so it reverts to its original look, and resets edit mode! |

### How Does Double-Clicking an Object Open Its Task Panel in Edit Mode?
1. **For a full `DocumentObject` (like `DrawViewPart`, `DrawViewBalloon`, `DrawLeaderLine`)**:
   - When you double-click the object in the Model Tree or on the canvas, FreeCAD calls `ViewProvider::doubleClicked()`, which calls `Gui::Document::setEdit(this, Gui::ViewProvider::Default)`, which calls **`ViewProvider::setEdit(int ModNum)`**!
   - Inside `ViewProviderBalloon::setEdit` (or `ViewProviderLeader::setEdit`), it calls:
     ```cpp
     Gui::Control().showDialog(new TaskDlgBalloon(qBalloon, this));
     ```
2. **For a `QGIEdge` (like double-clicking a Centerline, Cosmetic Circle, or 3D Edge on the canvas)**:
   - Look back at [`QGIEdge::mouseDoubleClickEvent`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIEdge.cpp#L102-L112) (or the toolbar command in `CommandAnnotate.cpp`): it checks what kind of edge was selected and calls `Gui::Control().showDialog(...)` with the edit-mode constructor!

---

## 6.3 Python Bindings (`*.pyi` + `*PyImp.cpp`) & Hybrid Python Tools

FreeCAD is deeply scriptable: almost every C++ feature in `src/Mod/TechDraw/App/` exposes methods to Python so macros, unit tests (`TestTechDrawApp.py`), and Python tools (`src/Mod/TechDraw/TechDrawTools/`) can call them.

### 6.3.1 Modern `.pyi` Stubs vs Legacy `*Py.xml` Files

> [!IMPORTANT]
> **Historical Transition Note (Why `git show` from 2023/2024 looks slightly different from 2025/2026)**:
> - If you run `git show` on a commit from 2023 or 2024 (like `0b191c477b` or `33a3c84d92`), you will see Python bindings defined in XML files named `*Py.xml` (e.g., `DrawViewPartPy.xml`) using `generate_from_xml(...)` in `CMakeLists.txt`.
> - **In the current FreeCAD codebase**, all `*Py.xml` files in TechDraw have been replaced by clean **Python type-stub `.pyi` files** (e.g., [`DrawBrokenView.pyi`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawBrokenView.pyi), [`DrawViewPart.pyi`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawViewPart.pyi)) compiled by **`generate_from_py(ClassName)`** in [`src/Mod/TechDraw/App/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CMakeLists.txt#L20-L46)!

Let's see how the `.pyi` + `PyImp.cpp` pair works using [`DrawBrokenView.pyi`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawBrokenView.pyi) and [`DrawBrokenViewPyImp.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/DrawBrokenViewPyImp.cpp):

1. **In `DrawBrokenView.pyi`**: You declare the Python class signature and method docstrings/types:
   ```python
   @export(
       Include="Mod/TechDraw/App/DrawBrokenView.h",
       Namespace="TechDraw",
       FatherInclude="Mod/TechDraw/App/DrawViewPartPy.h",
   )
   class DrawBrokenView(DrawViewPart):
       def mapPoint3dToView(self, point: Vector, /) -> Vector:
           """point2d = mapPoint3dToView(point3d)..."""
           ...
   ```
2. **CMake runs `generate_from_py(DrawBrokenView)`**:
   - Automatically generates `DrawBrokenViewPy.h` and `DrawBrokenViewPy.cpp` in your build directory!
3. **In `DrawBrokenViewPyImp.cpp`**: You write the C++ implementation of `DrawBrokenViewPy::mapPoint3dToView(PyObject* args)` using Python's C API (`PyArg_ParseTuple`) and `getDrawBrokenViewPtr()` (which returns your underlying C++ `TechDraw::DrawBrokenView*` pointer!):
   ```cpp
   PyObject* DrawBrokenViewPy::mapPoint3dToView(PyObject *args)
   {
       PyObject* pPoint3d = nullptr;
       if (!PyArg_ParseTuple(args, "O!", &(Base::VectorPy::Type), &pPoint3d)) {
           return nullptr;
       }
       DrawBrokenView* dvp = getDrawBrokenViewPtr();
       Base::Vector3d point3d = static_cast<Base::VectorPy*>(pPoint3d)->value();
       Base::Vector3d point2d = dvp->mapPoint3dToView(point3d);
       return new Base::VectorPy(new Base::Vector3d(point2d));
   }
   ```

---

## 6.4 Preferences, Icons (`.qrc`), and the CMake Build System

### 6.4.1 Reading User Preferences (`Preferences` & `PreferencesGui`)
Never hardcode colors, default line widths, font sizes, or projection conventions! TechDraw provides two static helper classes:
- **[`TechDraw::Preferences`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/Preferences.h)** (usable in both `App/` and `Gui/`):
  - `Preferences::labelFont()`, `Preferences::labelFontSizeMM()`, `Preferences::defaultTemplate()`, `Preferences::lineGroup()`, `Preferences::projectionAngle()`, `Preferences::getPreferenceGroup("General")->GetBool("MyPref", defaultValue)`.
- **[`TechDrawGui::PreferencesGui`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/PreferencesGui.h)** (usable in `Gui/`—returns Qt types like `QColor`, `QFont`):
  - `PreferencesGui::normalQColor()`, `PreferencesGui::preselectQColor()`, `PreferencesGui::selectQColor()`, `PreferencesGui::vertexQColor()`, `PreferencesGui::centerQColor()`, `PreferencesGui::dimQColor()`, `PreferencesGui::leaderQColor()`.

### 6.4.2 Adding Icons to `Resources/TechDraw.qrc`
When you set `sPixmap = "actions/TechDraw_MyFeature";` in a Command constructor, where does FreeCAD find that SVG file?
1. Place the SVG file in `src/Mod/TechDraw/Gui/Resources/icons/actions/TechDraw_MyFeature.svg`.
2. Add `<file>icons/actions/TechDraw_MyFeature.svg</file>` to the XML list inside [`src/Mod/TechDraw/Gui/Resources/TechDraw.qrc`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Resources/TechDraw.qrc).
   *(Qt's Resource Compiler `rcc` compiles everything listed in `TechDraw.qrc` directly into the `TechDrawGui.so` binary! If you put an `.svg` file on disk but forget to add its `<file>` line to `TechDraw.qrc`, the button will show a blank/broken "X" icon on the toolbar!)*

### 6.4.3 Where to Add Files in `CMakeLists.txt`
- **In [`src/Mod/TechDraw/App/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CMakeLists.txt)**:
  - If adding a Python binding stub `MyClass.pyi`: add `generate_from_py(MyClass)` at the top, and add `MyClass.pyi` and `MyClassPyImp.cpp` to `SET(Python_SRCS ...)`.
  - If adding a `Draw*` feature class: add `DrawMyFeature.cpp` and `DrawMyFeature.h` to `SET(Draw_SRCS ...)`.
  - If adding a helper class in `App/`: add `.cpp` and `.h` to `SET(TechDraw_SRCS ...)`.
- **In [`src/Mod/TechDraw/Gui/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CMakeLists.txt)**:
  - **Crucial for `.ui` files**: If you create `TaskMyFeature.ui`, you must add `TaskMyFeature.ui` to **BOTH** `set(TechDrawGui_UIC_SRCS ...)` (lines 35–74) **AND** `SET(TechDrawGui_SRCS ...)` (alongside `TaskMyFeature.cpp` and `TaskMyFeature.h`)!
  - If adding a new `QGI*` graphics item or `ViewProvider*`: add `.cpp` and `.h` to `SET(TechDrawGui_SRCS ...)`.

---

*End of Phase 6. Phase 7 (the final phase) will bring everything together into **Step-by-Step Feature Blueprints (Checklists) & The Troubleshooting Cookbook** so you can build your 3 features with 100% confidence.*


---

# Phase 7: Step-by-Step Feature Blueprints & Troubleshooting Cookbook

When you sit down to build your three TechDraw features on your own without AI, your first step is to ask:
> **"Which architectural archetype does my feature belong to?"**

Almost every feature ever added to TechDraw falls into one (or a combination) of three blueprints:
- **Blueprint A**: A new **Toolbar/Menu Command** (with or without a **Task Panel Dialog**) that creates or modifies existing objects, properties, dimensions, or cosmetic geometry (`CosmeticVertex`, `CosmeticEdge`, `CenterLine`, `GeomFormat`).
- **Blueprint B**: A brand-new **`App::DocumentObject` View/Feature** (`DrawMyFeature`) with its own `ViewProvider` and `QGIView` on the drawing page.
- **Blueprint C**: A new **2D Graphics Item / Decoration (`QGI*`)** rendered inside `QGIViewPart` (or another `QGIView`).

Below are the complete, step-by-step checklists and code templates for all three blueprints, followed by the **Troubleshooting Matrix** for every compiler, linker, and runtime error you might encounter.

---

## 7.1 Blueprint A: Adding a New Command + Task Panel Dialog

*(Reference Commit in Git History: `git show 0b191c477b` — `TaskCosmeticCircle`)*

### Step-by-Step Checklist
- [ ] **Step 1 (Icon)**: Place your icon at `src/Mod/TechDraw/Gui/Resources/icons/actions/TechDraw_MyFeature.svg` and add `<file>icons/actions/TechDraw_MyFeature.svg</file>` to [`src/Mod/TechDraw/Gui/Resources/TechDraw.qrc`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Resources/TechDraw.qrc).
- [ ] **Step 2 (UI Form)**: Copy a similar `.ui` file (e.g., [`TaskCosVertex.ui`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskCosVertex.ui) or [`TaskCosmeticCircle.ui`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/TaskCosmeticCircle.ui)) to `src/Mod/TechDraw/Gui/TaskMyFeature.ui`. Change the root `<class>TechDrawGui::TaskMyFeature</class>` and `<widget class="QWidget" name="TechDrawGui::TaskMyFeature">` tags at the top of the XML!
- [ ] **Step 3 (Task Header & Source)**: Create `src/Mod/TechDraw/Gui/TaskMyFeature.h` and `src/Mod/TechDraw/Gui/TaskMyFeature.cpp` defining `TaskMyFeature` (`QWidget`) and `TaskDlgMyFeature` (`Gui::TaskView::TaskDialog`).
- [ ] **Step 4 (CMake)**: In [`src/Mod/TechDraw/Gui/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CMakeLists.txt):
  - Add `TaskMyFeature.ui` to `set(TechDrawGui_UIC_SRCS ...)`.
  - Add `TaskMyFeature.ui`, `TaskMyFeature.cpp`, and `TaskMyFeature.h` to `SET(TechDrawGui_SRCS ...)`.
- [ ] **Step 5 (Command)**: In the appropriate `Command*.cpp` file (e.g., [`CommandAnnotate.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CommandAnnotate.cpp)):
  - `#include "TaskMyFeature.h"`
  - Define `DEF_STD_CMD_A(CmdTechDrawMyFeature)` with `activated(int iMsg)` and `isActive()`.
  - Register `rcCmdMgr.addCommand(new CmdTechDrawMyFeature());` inside `CreateTechDrawCommands*()` at the bottom of that file.
- [ ] **Step 6 (Menu & Toolbar)**: In [`src/Mod/TechDraw/Gui/Workbench.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/Workbench.cpp), add `"TechDraw_MyFeature"` to `setupMenuBar()` and `setupToolBars()`.

### Clean Skeleton for `TaskMyFeature.h`
```cpp
#pragma once

#include <memory>
#include <Gui/TaskView/TaskDialog.h>
#include <Gui/TaskView/TaskView.h>
#include <Mod/TechDraw/TechDrawGlobal.h>

namespace TechDraw {
class DrawViewPart;
}

namespace TechDrawGui {

class Ui_TaskMyFeature;

class TaskMyFeature : public QWidget
{
    Q_OBJECT

public:
    explicit TaskMyFeature(TechDraw::DrawViewPart* partFeat);
    ~TaskMyFeature() override;

    virtual bool accept();
    virtual bool reject();

protected Q_SLOTS:
    void onValueChanged();

private:
    std::unique_ptr<Ui_TaskMyFeature> ui;
    TechDraw::DrawViewPart* m_partFeat;
};

class TaskDlgMyFeature : public Gui::TaskView::TaskDialog
{
    Q_OBJECT

public:
    explicit TaskDlgMyFeature(TechDraw::DrawViewPart* partFeat);
    ~TaskDlgMyFeature() override = default;

    void open() override {}
    void clicked(int) override {}
    bool accept() override { return widget->accept(); }
    bool reject() override { return widget->reject(); }
    bool isAllowedAlterDocument() const override { return false; }

private:
    TaskMyFeature* widget;
    Gui::TaskView::TaskBox* taskbox;
};

} // namespace TechDrawGui
```

### Clean Skeleton for `TaskMyFeature.cpp`
```cpp
#include <Gui/Command.h>
#include <Gui/Control.h>
#include <Gui/BitmapFactory.h>
#include <Mod/TechDraw/App/DrawViewPart.h>

#include "TaskMyFeature.h"
#include "ui_TaskMyFeature.h"

using namespace Gui;
using namespace TechDraw;
using namespace TechDrawGui;

TaskMyFeature::TaskMyFeature(TechDraw::DrawViewPart* partFeat) :
    ui(new Ui_TaskMyFeature),
    m_partFeat(partFeat)
{
    ui->setupUi(this);

    Gui::Command::openCommand(QT_TRANSLATE_NOOP("Command", "My Feature"));

    // Initialize UI widgets BEFORE connecting signals (or use QSignalBlocker)
    // connect(ui->qsbMyVal, qOverload<double>(&QuantitySpinBox::valueChanged),
    //         this, &TaskMyFeature::onValueChanged);
}

TaskMyFeature::~TaskMyFeature() = default;

void TaskMyFeature::onValueChanged()
{
    // Update feature/cosmetic and trigger live repaint:
    m_partFeat->recomputeFeature();
}

bool TaskMyFeature::accept()
{
    Gui::Command::commitCommand();
    m_partFeat->recomputeFeature();
    Gui::Command::doCommand(Gui::Command::Gui, "Gui.ActiveDocument.resetEdit()");
    return true;
}

bool TaskMyFeature::reject()
{
    Gui::Command::abortCommand();
    m_partFeat->recomputeFeature();
    Gui::Command::doCommand(Gui::Command::Gui, "Gui.ActiveDocument.resetEdit()");
    return true;
}

// ============================================================================
// TaskDlgMyFeature
// ============================================================================

TaskDlgMyFeature::TaskDlgMyFeature(TechDraw::DrawViewPart* partFeat)
{
    widget = new TaskMyFeature(partFeat);
    taskbox = new Gui::TaskView::TaskBox(
        Gui::BitmapFactory().pixmap("actions/TechDraw_MyFeature"),
        widget->windowTitle(), true, nullptr);
    taskbox->groupLayout()->addWidget(widget);
    Content.push_back(taskbox);
}

#include <Mod/TechDraw/Gui/moc_TaskMyFeature.cpp>
```

---

## 7.2 Blueprint B: Adding a Brand-New `App::DocumentObject` View/Feature End-to-End

*(Reference Commit in Git History: `git show 33a3c84d92` — `DrawBrokenView`)*

If your feature introduces a brand-new object type in the Model Tree (e.g., `TechDraw::DrawMyView` inheriting from `DrawView` or `DrawViewPart`), here is every place in `App/` and `Gui/` that must be wired:

### Part 1: The `App/` Layer Checklist
- [ ] **1. `src/Mod/TechDraw/App/DrawMyView.h`**:
  - Use `class TechDrawExport DrawMyView : public TechDraw::DrawView` (or `DrawViewPart`).
  - Include `PROPERTY_HEADER_WITH_OVERRIDE(TechDraw::DrawMyView);` inside the class body.
  - Declare your `App::Property*` members (`ADD_PROPERTY_TYPE` in constructor).
  - Override `execute()`, `mustExecute()`, and `getViewProviderName()`:
    ```cpp
    const char* getViewProviderName() const override {
        return "TechDrawGui::ViewProviderMyView"; // Or reuse ViewProviderViewPart!
    }
    ```
  - At the bottom of the header (inside `namespace TechDraw`), add the Python feature alias:
    ```cpp
    using DrawMyViewPython = App::FeaturePythonT<DrawMyView>;
    ```
- [ ] **2. `src/Mod/TechDraw/App/DrawMyView.cpp`**:
  - Add `PROPERTY_SOURCE(TechDraw::DrawMyView, TechDraw::DrawView)` at top level.
  - At the bottom of `.cpp`, define the Python feature specialization:
    ```cpp
    namespace App {
    /// @cond DOXERR
    PROPERTY_SOURCE_TEMPLATE(TechDraw::DrawMyViewPython, TechDraw::DrawMyView)
    template<> const char* TechDraw::DrawMyViewPython::getViewProviderName() const {
        return "TechDrawGui::ViewProviderMyView";
    }
    /// @endcond
    template class TechDrawExport FeaturePythonT<TechDraw::DrawMyView>;
    }
    ```
- [ ] **3. Python Bindings (Optional, if adding custom C++ methods callable from Python)**:
  - Create `DrawMyView.pyi` and `DrawMyViewPyImp.cpp`.
  - Add `generate_from_py(DrawMyView)` to `src/Mod/TechDraw/App/CMakeLists.txt`.
- [ ] **4. Register the Type in [`src/Mod/TechDraw/App/AppTechDraw.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/AppTechDraw.cpp)**:
  - `#include "DrawMyView.h"`
  - Inside `PyMOD_INIT_FUNC(TechDraw)`, call **after** its parent class `::init()`:
    ```cpp
    TechDraw::DrawMyView::init();
    TechDraw::DrawMyViewPython::init();
    ```
- [ ] **5. Add `DrawMyView.cpp` and `DrawMyView.h` to `Draw_SRCS` in [`src/Mod/TechDraw/App/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/CMakeLists.txt)**.

### Part 2: The `Gui/` Layer Checklist
*(Note: If your class inherits from `DrawViewPart` and doesn't need a new `QGIView` subclass—like `DrawViewDetail` and `DrawBrokenView`—you can return `"TechDrawGui::ViewProviderViewPart"` from `getViewProviderName()` and skip creating a new ViewProvider or `QGIView`!)*
If your class **does** need its own `ViewProviderMyView` and `QGIMyView`:
- [ ] **1. `ViewProviderMyView.h` & `.cpp`**:
  - Inherit from `ViewProviderDrawingView` (or `ViewProviderViewPart`).
  - Use `PROPERTY_HEADER_WITH_OVERRIDE(TechDrawGui::ViewProviderMyView);` and `PROPERTY_SOURCE(TechDrawGui::ViewProviderMyView, TechDrawGui::ViewProviderDrawingView)`.
  - Register `TechDrawGui::ViewProviderMyView::init();` in [`src/Mod/TechDraw/Gui/AppTechDrawGui.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/AppTechDrawGui.cpp) **after** `ViewProviderDrawingView::init()`.
- [ ] **2. `QGIMyView.h` & `.cpp`**:
  - Add `QGIMyView` to the enum in [`src/Mod/TechDraw/Gui/QGIUserTypes.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIUserTypes.h).
  - Inherit from `QGIView` (or `QGIViewPart`), declare `enum {Type = UserType::QGIMyView};`, and override `draw()` and `updateView(bool update)`.
- [ ] **3. Hook into [`QGSPage.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.h) and [`QGSPage.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.cpp)**:
  - Add `QGIView* addMyView(TechDraw::DrawMyView* myFeat);` to `QGSPage`.
  - In `QGSPage::attachView(App::DocumentObject* obj)`, add:
    ```cpp
    else if (auto o = freecad_cast<TechDraw::DrawMyView*>(obj)) {
        qview = addMyView(o);
    }
    ```
    **BEFORE** the `else if` branch of its parent class!
- [ ] **4. Add all new `.h` and `.cpp` files to `TechDrawGui_SRCS` in [`src/Mod/TechDraw/Gui/CMakeLists.txt`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/CMakeLists.txt)**.

---

## 7.3 Blueprint C: Adding a New `QGraphicsItem` Primitive or Decoration Inside a View

Suppose you want to draw a new visual symbol, line, or interactive graphic inside `QGIViewPart` (similar to `QGIBreakLine`, `QGICenterLine`, `QGIHighlight`, or `QGICMark`):

- [ ] **Step 1: Choose the Right Base Class**:
  - Should the user be able to **hover-preselect (yellow) and click-select (green)** this item as a single `QPainterPath`? $\rightarrow$ Inherit from **[`TechDrawGui::QGIPrimPath`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIPrimPath.h)**.
  - Is it a **composite decoration** (made of multiple lines, arrows, and text labels grouped together) that is not directly selected as an `"EdgeN"`/`"VertexN"` sub-element? $\rightarrow$ Inherit from **[`TechDrawGui::QGIDecoration`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIDecoration.h)**.
- [ ] **Step 2: Register its `UserType` and `ZVALUE`**:
  - Add an entry to [`QGIUserTypes.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIUserTypes.h) and define `enum {Type = UserType::QGIMyItem}; int type() const override { return Type; }`.
  - Pick an appropriate Z-layer from [`ZVALUE.h`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/ZVALUE.h) (or add a constant there) and call `setZValue(ZVALUE::...)`.
- [ ] **Step 3: Convert Coordinates Using `Rez::guiX()`**:
  - Remember: all geometry inside `QGIViewPart` must have its millimeter coordinates multiplied by `Rez::guiX(...)` (and Y inverted if coming from Cartesian `+Y`-up math!).
- [ ] **Step 4: Call it from `QGIViewPart::draw()` and Clean It Up!**:
  - In [`QGIViewPart::draw()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp#L258-L286), call your `drawMyItems()` helper.
  - **Crucial**: Make sure [`QGIViewPart::removePrimitives()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGIViewPart.cpp) or `QGIViewPart::removeDecorations()` recognizes your new `UserType::QGIMyItem` (or inherits from `QGIDecoration` which `removeDecorations()` automatically deletes via `dynamic_cast<QGIDecoration*>`)! If neither `removePrimitives()` nor `removeDecorations()` deletes your item, **every time the view redraws, a duplicate copy of your item will pile up on top of the old one!**

---

## 7.4 The Complete Compiler, Linker & Runtime Troubleshooting Cookbook

When building your features without AI, keep this table open next to your terminal. Every error below has a deterministic cause and fix:

| Symptom / Error Message | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| **Compiler Error**:<br>`fatal error: ui_TaskMyFeature.h: No such file or directory` | CMake's `AUTOUIC` didn't run on `TaskMyFeature.ui`. | Add `TaskMyFeature.ui` to **both** `TechDrawGui_UIC_SRCS` and `TechDrawGui_SRCS` in `src/Mod/TechDraw/Gui/CMakeLists.txt` and re-run CMake. |
| **Compiler Error** in generated `ui_TaskMyFeature.h`:<br>`class Ui_TaskOldName` doesn't match `Ui_TaskMyFeature` | You copied `TaskOldName.ui` to `TaskMyFeature.ui` and forgot to change the `<class>` tag inside the `.ui` XML file. | Open `TaskMyFeature.ui` in a text editor and change `<class>TechDrawGui::TaskOldName</class>` on line 2 to `<class>TechDrawGui::TaskMyFeature</class>`. |
| **Linker Error**:<br>`undefined reference to vtable for TechDrawGui::TaskMyFeature` | You added `Q_OBJECT` to `TaskMyFeature.h`, and either:<br>1. `moc` wasn't triggered, or<br>2. You declared a `virtual` function or `Q_SLOTS` method in `.h` that has no body in `.cpp`. | 1. Ensure `TaskMyFeature.h` is listed in `Gui/CMakeLists.txt`.<br>2. Add `#include <Mod/TechDraw/Gui/moc_TaskMyFeature.cpp>` at the very bottom of `TaskMyFeature.cpp`.<br>3. Check that every slot/virtual method declared in `.h` is implemented in `.cpp`. |
| **Linker Error** in `Gui` (`TechDrawGui.so`):<br>`undefined reference to TechDraw::MyClass::myMethod()` | `MyClass` lives in `App/` (`TechDraw.so`), and you called it from `Gui/` (`TechDrawGui.so`) without exporting the symbol across the DLL/shared-library boundary. | Add `TechDrawExport` to the class declaration: `class TechDrawExport MyClass ...` and `#include <Mod/TechDraw/TechDrawGlobal.h>`. |
| **Runtime Error / Crash** when calling `addObject<TechDraw::DrawMyView>()`:<br>`Base::TypeError` or `nullptr` returned | You wrote `PROPERTY_SOURCE(...)` in `DrawMyView.cpp`, which defines `DrawMyView::init()`, **but you never called `DrawMyView::init()` at module startup!** | Add `TechDraw::DrawMyView::init();` to [`AppTechDraw.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/App/AppTechDraw.cpp) *after* its parent class's `::init()` call! (Same for `ViewProvider*::init()` in [`AppTechDrawGui.cpp`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/AppTechDrawGui.cpp)). |
| **Runtime Bug**:<br>My new `DrawMyView` appears in the Model Tree, its `execute()` runs, **but nothing appears on the `DrawPage` canvas!** | Either:<br>1. You didn't call `page->addView(myView)` when creating it.<br>2. `QGSPage::attachView()` doesn't have an `else if` branch for `DrawMyView`, or its parent class's `else if` branch came *before* it! | 1. Ensure `page->addView(myView)` is called in your Command.<br>2. Check [`QGSPage::attachView()`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/Gui/QGSPage.cpp#L365-L426) and place `freecad_cast<DrawMyView*>(obj)` *above* its base class. |
| **Runtime Visual Bug**:<br>My graphics item is **10x too small** (tiny speck near `(0,0)`) or **10x too huge**! | You forgot to convert between `App` millimeters and `Gui` Qt scene units (`1 mm = 10 scene units`)! | Multiply `App` millimeter values by **`Rez::guiX(val)`** before passing them to `QPainterPath`, `setPos()`, or `setWidth()`. Divide Qt scene coordinates by **`Rez::appX(val)`** before saving to `App` properties. |
| **Runtime Visual Bug**:<br>My point/line appears **mirrored upside-down** across the horizontal X-axis! | You mixed `App` Cartesian coordinates ($+Y$ is UP) with Qt `QGraphicsScene` coordinates ($+Y$ is DOWN). | Use **`DrawUtil::invertY(vec)`** (or negate `.y` / `.y()`) when crossing between user-facing Cartesian coordinates and Qt/HLR display coordinates. |
| **Runtime Visual Bug**:<br>Every time the view recomputes or I change a spinbox in my Task Panel, **old copies of my lines stay on screen** and pile up! | Your custom `QGraphicsItem` is added to `QGIViewPart` during `draw()`, but `removePrimitives()` / `removeDecorations()` doesn't delete it before redrawing. | Inherit from `QGIDecoration` (auto-cleaned by `removeDecorations()`) or add your `UserType::QGIMyItem` to `QGIViewPart::removePrimitives()`. |
| **Runtime Visual Bug**:<br>When my custom `QGraphicsItem` changes size, **clipping artifacts or ghost pixels** remain on the canvas! | You modified the geometry that `boundingRect()` depends on without notifying `QGraphicsScene`'s BSP spatial index first. | Call **`prepareGeometryChange()`** inside your `QGraphicsItem` method *immediately before* updating the member variables used by `boundingRect()`. |
| **Runtime Bug**:<br>My toolbar button shows a **black "X" icon** instead of my `.svg` file! | The `.svg` file is on disk, or listed in `TechDraw.qrc`, but the prefix doesn't match `sPixmap`. | If `TechDraw.qrc` has `<file>icons/actions/TechDraw_MyFeature.svg</file>`, then in `Command*.cpp` set `sPixmap = "actions/TechDraw_MyFeature";` (without `.svg` and without `icons/`). |
| **Runtime Freeze / Crash**:<br>FreeCAD freezes in an **infinite recursion loop** (`SIGSEGV` stack overflow) when I change a property! | Inside `onChanged(const App::Property* prop)`, you modified a property or called `recomputeFeature()`, which triggered `onChanged()` again! | Never call `execute()` or `recomputeFeature()` inside `onChanged()`. If `onChanged` must update a companion property, guard it with `if ( std::abs(oldVal - newVal) > Precision::Confusion() )` or `Base::ObjectStatusLocker`. |

---

## 7.5 How to Build Faster and Run TechDraw Unit Tests

### 1. Building Only TechDraw (Instead of All of FreeCAD!)
When you are iterating on C++ code inside `src/Mod/TechDraw`, **never build the entire FreeCAD solution**—tell `cmake --build` (or `ninja` / `make`) to build only the `TechDraw` and `TechDrawGui` targets:

```bash
# If your build directory is named 'build':
cmake --build build --target TechDraw TechDrawGui -j$(nproc)
```
This compiles only the modified files in `src/Mod/TechDraw` and links `TechDraw.so` and `TechDrawGui.so` in a few seconds!

### 2. Running the Automated TechDraw Test Suites
TechDraw has two built-in Python unit test suites right in `src/Mod/TechDraw/`:
- **[`TestTechDrawApp.py`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/TestTechDrawApp.py)** (Headless `App` tests located in `src/Mod/TechDraw/TDTest/`):
  ```bash
  ./build/bin/FreeCADCmd -t TestTechDrawApp
  ```
- **[`TestTechDrawGui.py`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/TestTechDrawGui.py)** (`Gui` tests):
  ```bash
  ./build/bin/FreeCAD -t TestTechDrawGui
  ```

Look inside [`src/Mod/TechDraw/TDTest/`](file:///home/mohamed/FreeCAD/src/Mod/TechDraw/TDTest/) (e.g., `DVPartTest.py`, `DVDimensionTest.py`, `DVSectionTest.py`, `CosmeticTest.py`) to see how easy it is to write a 20-line Python script that creates a test document, adds a `DrawPage` and `DrawViewPart`, invokes your new feature, and asserts the result!

---

*You now have the complete architectural map, Qt foundation, pre-AI investigative toolkit, and implementation blueprints for `src/Mod/TechDraw`. Go build those three features—you've got this!*
