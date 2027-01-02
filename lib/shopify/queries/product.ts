import productFragment from '../fragments/product';
import seoFragment from '../fragments/seo';

export const getProductQuery = /* GraphQL */ `
  query getProduct($handle: String!) {
    product(handle: $handle) {
      ...product
      description
      seo {
        ...seo
      }
      metafields(
        identifiers: [
          { namespace: "custom", key: "benefici" }
          { namespace: "custom", key: "ingredienti" }
          { namespace: "custom", key: "modalita_uso" }
          { namespace: "custom", key: "storia" }
          { namespace: "custom", key: "indicazioni_prodotto" }
          { namespace: "custom", key: "cura_e_mantenimento" }
        ]
      ) {
        key
        value
      }
    }
  }
  ${productFragment}
  ${seoFragment}
`;

export const getProductsQuery = /* GraphQL */ `
  query getProducts($sortKey: ProductSortKeys, $reverse: Boolean, $query: String, $first: Int!) {
    products(sortKey: $sortKey, reverse: $reverse, query: $query, first: $first) {
      edges {
        node {
          ...product
        }
      }
    }
  }
  ${productFragment}
`;

export const getHomeProductsQuery = /* GraphQL */ `
  query getHomeProducts(
    $query: String!
    $cleanser: String!
    $vitaminC: String!
    $serum: String!
    $dayCream: String!
    $oil: String!
    $nightCream: String!
  ) {
    bestSellers: products(first: 8, sortKey: BEST_SELLING, query: $query) {
      edges {
        node {
          ...product
        }
      }
    }
    cleanser: product(handle: $cleanser) {
      ...product
    }
    vitaminC: product(handle: $vitaminC) {
      ...product
    }
    serum: product(handle: $serum) {
      ...product
    }
    dayCream: product(handle: $dayCream) {
      ...product
    }
    oil: product(handle: $oil) {
      ...product
    }
    nightCream: product(handle: $nightCream) {
      ...product
    }
  }
  ${productFragment}
`;

export const getFooterProductsQuery = /* GraphQL */ `
  query getFooterProducts($query: String!) {
    products(first: 6, query: $query) {
      edges {
        node {
          handle
          title
          tags
        }
      }
    }
  }
`;

export const getProductRecommendationsQuery = /* GraphQL */ `
  query getProductRecommendations($productId: ID!) {
    productRecommendations(productId: $productId) {
      ...product
    }
  }
  ${productFragment}
`;
