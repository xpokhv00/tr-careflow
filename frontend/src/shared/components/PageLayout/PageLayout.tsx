import { DynamicPage } from '@ui5/webcomponents-react/DynamicPage';
import { DynamicPageTitle } from '@ui5/webcomponents-react/DynamicPageTitle';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';

type PageLayoutProps = React.PropsWithChildren<{
  title: string;
  subtitle?: string;
  actions?: React.ReactElement;
}>;

export const PageLayout: React.FC<PageLayoutProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => (
  <DynamicPage
    titleArea={
      <DynamicPageTitle
        heading={
          <Title level="H1" size="H4">
            {title}
          </Title>
        }
        subheading={
          subtitle === undefined ? undefined : <Text>{subtitle}</Text>
        }
        actionsBar={actions}
      />
    }
  >
    {children}
  </DynamicPage>
);
