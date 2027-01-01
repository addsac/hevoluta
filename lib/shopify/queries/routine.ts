export const routineVariantsQuery = /* GraphQL */ `
  query RoutineVariants($ids: [ID!]!, $readStock: Boolean!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        product {
          title
          tags
        }
        availableForSale
        currentlyNotInStock
        quantityAvailable @include(if: $readStock)
        quantityRule {
          minimum
          maximum
          increment
        }
      }
    }
  }
`;
