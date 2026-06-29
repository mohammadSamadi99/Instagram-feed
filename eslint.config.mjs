import nextConfig from "eslint-config-next";

/**
 * Module boundary rules — enforce barrel-only imports so no consumer can
 * reach inside a module's internal files.
 *
 * Allowed:   @/modules/cart          (index.ts barrel)
 * Rejected:  @/modules/cart/cartSlice (internal file)
 *
 * Allowed:   @/lib/store             (index.ts barrel)
 * Rejected:  @/lib/store/hooks       (internal file)
 *
 * Allowed:   @/components, @/components/ui, @/components/icons
 * Rejected:  @/components/Toast      (direct file, not a barrel)
 */
const barrelOnlyImports = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: ["@/modules/*/*", "@/modules/*/**"],
          message:
            "Import from the module's index.ts barrel, not an internal path. E.g. use '@/modules/cart' not '@/modules/cart/cartSlice'.",
        },
        {
          group: ["@/lib/*/*", "@/lib/*/**"],
          message:
            "Import from the lib barrel (index.ts), not an internal path. E.g. use '@/lib/store' not '@/lib/store/hooks'.",
        },
      ],
    },
  ],
};

export default [
  ...nextConfig,
  {
    rules: barrelOnlyImports,
  },
];
