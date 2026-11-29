# Architecture and compatibility rules

## Module boundaries

The application is split into a stable desktop shell, a renderer, a small core, and independently registered feature modules.

- Core owns lifecycle, save versioning, event dispatch, player state, and shared interfaces.
- Feature modules own their own data, UI, and behavior.
- Country packs provide localization, legal/economic configuration, and content data.
- Profession packs provide career progression, jobs, tools, and narrative choices.

## Compatibility rules

1. A released core contract is versioned.
2. Modules declare the contract versions they support.
3. Modules may depend on core contracts, never on another feature module's private implementation.
4. New functionality is additive by default.
5. Save files include a schema version.
6. Save migrations are explicit, ordered, and tested against fixtures from earlier versions.
7. A module is not considered complete until its tests and the full build pass.
8. Changes to a previously completed module require a regression test and a documented reason.

## Planned layout

```
renderer/src/
  core/
    contracts/
    events/
    saves/
    player/
  modules/
    countries/
    professions/
    economy/
    housing/
    translation/
    companion/
  ui/
  world/
```

The folders will be introduced when their first implementation is ready; empty placeholder modules are avoided.
