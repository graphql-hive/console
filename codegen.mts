import { defineConfig } from '@eddeee888/gcg-typescript-resolver-files';
import { type CodegenConfig } from '@graphql-codegen/cli';
import { addTypenameSelectionDocumentTransform } from '@graphql-codegen/client-preset';
import { addIdSelectionDocumentTransform } from './scripts/codegen-add-id-selection';

const nectarExtensions = './packages/web/nectar/src/schema/extensions.graphql.ts';

const config: CodegenConfig = {
  schema: './packages/services/api/src/modules/*/module.graphql.ts',
  emitLegacyCommonJSImports: true,
  generates: {
    // API
    './packages/services/api/src': defineConfig(
      {
        typeDefsFilePath: false,
        mergeSchema: false,
        resolverGeneration: 'minimal',
        resolverMainFileMode: 'modules',
        resolverTypesPath: './__generated__/types.ts',
        scalarsOverrides: {
          DateTime: {
            type: { input: 'Date', output: 'Date | string | number' },
          },
          Date: { type: 'string' },
          SafeInt: { type: 'number' },
          ID: { type: 'string' },
        },
        typesPluginsConfig: {
          immutableTypes: true,
          namingConvention: 'change-case-all#pascalCase', // TODO: This is triggering a warning about type name not working 100% of the time. eddeee888 to fix in Server Preset by using `meta` field.
          contextType: 'GraphQLModules.ModuleContext',
          enumValues: {
            ProjectType: '../shared/entities#ProjectType',
            NativeFederationCompatibilityStatusType:
              '../shared/entities#NativeFederationCompatibilityStatusType',
            TargetAccessScope: '../modules/auth/providers/scopes#TargetAccessScope',
            ProjectAccessScope: '../modules/auth/providers/scopes#ProjectAccessScope',
            OrganizationAccessScope: '../modules/auth/providers/scopes#OrganizationAccessScope',
            SupportTicketPriority: '../shared/entities#SupportTicketPriority',
            SupportTicketStatus: '../shared/entities#SupportTicketStatus',
          },
          resolversNonOptionalTypename: {
            interfaceImplementingType: true,
            unionMember: true,
            excludeTypes: [
              'TokenInfoPayload',
              'OrganizationByInviteCodePayload',
              'JoinOrganizationPayload',
              'Schema',
              'GraphQLNamedType',
            ],
          },
        },
      },
      {
        hooks: {
          afterOneFileWrite: ['prettier --write'],
        },
      },
    ),
    // schema-ast omits the @oneOf definition (graphql-js treats it as built-in), but the
    // published schema needs it declared (#6679), so append it.
    './schema.graphql': {
      plugins: [
        'schema-ast',
        { add: { placement: 'append', content: 'directive @oneOf on INPUT_OBJECT' } },
      ],
      config: { includeDirectives: true },
    },
    './packages/web/app/src/gql/': {
      documents: ['./packages/web/app/src/{components,lib,pages,server}/**/*.{ts,tsx}'],
      preset: 'client',
      config: {
        enumType: 'native',
        scalars: {
          ID: 'string',
          DateTime64: 'string',
          JSONObject: 'Record<string,unknown>',
          DateTime: 'string',
          Date: 'string',
          SafeInt: 'number',
          JSONSchemaObject: 'json-schema-typed#JSONSchema',
        },
      },
      presetConfig: {
        persistedDocuments: true,
      },
      documentTransforms: [addTypenameSelectionDocumentTransform, addIdSelectionDocumentTransform],
    },
    './packages/web/app/src/gql/schema.ts': {
      plugins: ['urql-introspection'],
      config: {
        useTypeImports: true,
        module: 'es2015',
      },
    },
    // Nectar: the schema it answers in the browser, and the types its answers are held to. It is
    // the API's schema plus what the redesign draws and the API does not have yet.
    './packages/web/nectar/src/__generated__/schema.graphql': {
      schema: nectarExtensions,
      plugins: ['schema-ast'],
      config: { includeDirectives: true },
    },
    './packages/web/nectar/src/__generated__/types.ts': {
      schema: nectarExtensions,
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useTypeImports: true,
        enumsAsTypes: true,
        scalars: {
          ID: 'string',
          DateTime: 'string',
          DateTime64: 'string',
          Date: 'string',
          SafeInt: 'number',
          JSON: 'unknown',
          JSONObject: 'Record<string, unknown>',
          JSONSchemaObject: 'Record<string, unknown>',
        },
        contextType: '../answer/context#Context',
        // Nectar answers without waiting, so a resolver may not return a promise.
        resolverTypeWrapperSignature: 'T',
        defaultMapper: '../answer/parent#Parent<{T}>',
        mappers: {
          Organization: '../world/world#OrganizationNode',
          Project: '../world/world#ProjectNode',
          Target: '../world/world#TargetNode',
          Member: '../world/world#MemberNode',
          MemberRole: '../world/world#RoleNode',
          User: '../world/types#Person',
          SchemaVersion: '../world/history#VersionNode',
          SchemaChange: '../world/history#ChangeNode',
          SchemaCheck: '../world/history#CheckNode',
          SuccessfulSchemaCheck: '../world/history#CheckNode',
          FailedSchemaCheck: '../world/history#CheckNode',
          OperationsStats: '../world/traffic#StatsNode',
          ClientStats: '../world/traffic#StatsNode',
          SchemaCoordinateStats: '../world/traffic#StatsNode',
          SchemaProposal: '../world/history#ProposalNode',
          SchemaProposalReview: '../world/history#ReviewNode',
          AlertSlackChannel: '../world/alerts#ChannelNode',
          AlertWebhookChannel: '../world/alerts#ChannelNode',
          TeamsWebhookChannel: '../world/alerts#ChannelNode',
          DiscordWebhookChannel: '../world/alerts#ChannelNode',
          Alert: '../world/alerts#AlertNode',
          Delivery: '../world/deliveries#DeliveryNode',
          DeliveryStats: '../world/deliveries#DeliveryStatsNode',
          SavedFilter: '../world/alerts#FilterNode',
          Token: '../world/settings#RegistryTokenNode',
          ConditionalBreakingChangeConfiguration: '../world/settings#Conditional',
          MetricAlertRule: '../world/alerts#RuleNode',
          MetricAlertRuleIncident: '../world/alerts#IncidentNode',
          MetricAlertRuleStateChange: '../world/alerts#StateChangeNode',
          ActivityEntry: '../world/activity#ActivityNode',
          AttentionItem: '../world/activity#AttentionNode',
          AuditLogEvent: '../world/events#EventNode',
          NotificationChannel: '../world/alerts#ChannelNode',
          ViewerPreferences: '../world/preferences#PreferencesNode',
          HiddenItem: '../world/preferences#HiddenNode',
          CompositionVersion: '../world/composition#CompositionVersionNode',
          CompositionUpgradeReport: '../world/composition#UpgradeReportNode',
          TargetComposition: '../world/composition#TargetCompositionNode',
          ViewerPins: '../world/pins#PinsNode',
          PinGroup: '../world/pins#PinGroupNode',
          Pin: '../world/pins#PinNode',
          DashboardBlock: '../world/dashboard#BlockNode',
          SchemaExplorer: '../world/explorer#ExplorerNode',
          UnusedSchemaExplorer: '../world/explorer#ExplorerNode',
          DeprecatedSchemaExplorer: '../world/explorer#ExplorerNode',
          GraphQLObjectType: '../world/explorer#TypeNode',
          GraphQLInterfaceType: '../world/explorer#TypeNode',
          GraphQLUnionType: '../world/explorer#TypeNode',
          GraphQLEnumType: '../world/explorer#TypeNode',
          GraphQLInputObjectType: '../world/explorer#TypeNode',
          GraphQLScalarType: '../world/explorer#TypeNode',
          GraphQLField: '../world/explorer#PartNode',
          GraphQLInputField: '../world/explorer#PartNode',
          GraphQLArgument: '../world/explorer#PartNode',
          GraphQLEnumValue: '../world/explorer#PartNode',
          GraphQLUnionTypeMember: '../world/explorer#PartNode',
          SchemaCoordinateUsage: '../world/explorer#UsageNode',
          OrganizationInvitation: '../world/membership#InvitationNode',
          OrganizationAccessToken: '../world/tokens#TokenNode',
          ProjectAccessToken: '../world/tokens#TokenNode',
          PersonalAccessToken: '../world/tokens#TokenNode',
          Group: '../world/sso#GroupNode',
          GroupRoleMapping: '../world/sso#MappingNode',
          OIDCIntegration: '../world/sso#IntegrationNode',
          OIDCIntegrationDomain: '../world/sso#DomainNode',
          SchemaPolicy: '../world/policy#PolicyNode',
          SchemaPolicyRule: '../world/policy-rules#PolicyRuleDefinition',
          SupportTicket: '../world/support#TicketNode',
          SupportTicketComment: '../world/support#CommentNode',
          BillingInvoice: '../world/billing#InvoiceNode',
          AppDeployment: '../world/apps#AppNode',
          GraphQLDocument: '../world/apps#DocumentNode',
          DocumentCollection: '../world/lab#CollectionNode',
          DocumentCollectionOperation: '../world/lab#CollectionOperationNode',
          PreflightScript: '../world/lab#PreflightNode',
          CdnAccessToken: '../world/lab#CdnTokenNode',
          Contract: '../world/lab#ContractNode',
          Trace: '../world/traces#TraceNode',
          TracesFilterOptions: '../world/traces#TraceList',
        },
      },
    },
    // Honeycomb: the queries its foundry previews send to nectar.
    './packages/web/honeycomb/src/fixtures/__generated__/': {
      schema: nectarExtensions,
      documents: ['./packages/web/honeycomb/src/fixtures/queries/*.ts'],
      preset: 'client',
      config: {
        useTypeImports: true,
        enumsAsTypes: true,
        scalars: {
          ID: 'string',
          DateTime: 'string',
          DateTime64: 'string',
          Date: 'string',
          SafeInt: 'number',
        },
      },
      presetConfig: {
        fragmentMasking: false,
      },
    },
    // CLI
    './packages/libraries/cli/src/gql/': {
      documents: ['./packages/libraries/cli/src/{commands,helpers}/**/*.ts'],
      preset: 'client',
      config: {
        enumType: 'native',
        useTypeImports: true,
      },
    },
    // Client
    'packages/libraries/core/src/client/__generated__/types.ts': {
      documents: ['./packages/libraries/core/src/client/**/*.ts'],
      config: {
        flattenGeneratedTypes: true,
      },
      plugins: ['typescript-operations'],
    },
    // Integration tests
    './integration-tests/testkit/gql/': {
      documents: ['./integration-tests/{testkit,tests}/**/*.ts'],
      preset: 'client',
      config: {
        enumType: 'native',
        scalars: {
          DateTime: 'string',
          Date: 'string',
          SafeInt: 'number',
        },
      },
    },
  },
};

export default config;
