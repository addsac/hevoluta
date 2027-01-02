import imageFragment from './image';

const articleFragment = /* GraphQL */ `
  fragment article on Article {
    id
    title
    image {
      ...image
    }
    handle
    tags
    publishedAt
  }
  ${imageFragment}
`;

export default articleFragment;
