# 0205: A second, low and wide tree, mixed in with the round one
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
Leaf Pile's row of big trees: "Since they all look the same, it starts to look repetitive ... come up with a tree 2 which looks similar but slightly different in order
to add variety? Remember that when we add a 2d tree, there needs to be a 3d version of it too." He picked the low and wide one of three paintings.
## Decision
- Two shared trees: the round one (`autumn-tree`, `tree-green`, 3D `spring-tree`) and the wide one (`autumn-tree-wide`, `tree-green-wide`, 3D `spring-tree-wide`).
  Each is still one asset for every season: the green one is the autumn painting recoloured in code.
- Every other tree in a row is the wide one (`treeAt(slot, i)`): the Spring and Autumn themes, Leaf Pile, Big Swing's hills, Bop the Bears and Cubo's Board Game.
- Both 3D trees are built from their paintings' own lumps and colours (`tools/blender/spring-things.py`), so they match the 2D ones.
## Replaces
Amends the one-tree rule of 2026-12-12 ("combine the trees so it's the same asset"): two trees now, not one.
