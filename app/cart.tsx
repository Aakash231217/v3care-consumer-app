import { useRouter } from 'expo-router';
import { Plus, ShieldCheck, ShoppingCart, Tag } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CartLineRow } from '@/components/CartLineRow';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  Row,
  ScreenHeader,
  StickyFooter,
  Text,
  useFooterSpacing,
  useToast,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cartTotals, useCartStore } from '@/store/cart';
import { useSessionStore } from '@/store/session';
import { colors, radius, spacing } from '@/theme';

/**
 * Cart.
 *
 * Prices here are the ones shown when each service was added, i.e. today's rate
 * card. They are re-requested for the chosen service date at checkout, which is
 * where a weekend or holiday rate would change the total.
 */
export default function CartScreen() {
  const router = useRouter();
  const toast = useToast();
  const footerSpacing = useFooterSpacing(108);

  const city = useSessionStore((state) => state.city);
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const clear = useCartStore((state) => state.clear);

  const totals = cartTotals(items);

  if (items.length === 0) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Your cart" />
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          message="Add a service and it will show up here with its price, ready to book."
          actionLabel="Browse services"
          onAction={() => router.replace('/(tabs)/services')}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Your cart"
        subtitle={`${totals.count} service${totals.count === 1 ? '' : 's'}${city ? ` · ${city.cityName}` : ''}`}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: footerSpacing }]}
        showsVerticalScrollIndicator={false}
      >
        <Card padded={false} style={styles.itemsCard}>
          {items.map((item, index) => (
            <View key={item.key} style={styles.itemWrap}>
              <CartLineRow
                item={item}
                onRemove={() => {
                  removeItem(item.key);
                  toast.info('Removed from cart.');
                }}
              />
              {index < items.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </Card>

        <Button
          label="Add another service"
          icon={Plus}
          variant="outline"
          onPress={() => router.push('/(tabs)/services')}
          fullWidth
          style={styles.addMore}
        />

        <Card style={styles.summaryCard}>
          <Text variant="h4">Price details</Text>

          <Row justify="space-between" style={styles.summaryRow}>
            <Text variant="body" tone="secondary">
              Item total
            </Text>
            <Text variant="bodyMedium">{formatCurrency(totals.listTotal)}</Text>
          </Row>

          {totals.savings > 0 ? (
            <Row justify="space-between" style={styles.summaryRow}>
              <Row gap={spacing.xs} align="center">
                <Tag size={14} color={colors.success} />
                <Text variant="body" tone="success">
                  Discount
                </Text>
              </Row>
              <Text variant="bodyMedium" tone="success">
                −{formatCurrency(totals.savings)}
              </Text>
            </Row>
          ) : null}

          <Row justify="space-between" style={styles.summaryRow}>
            <Text variant="body" tone="secondary">
              Visit charges
            </Text>
            <Text variant="bodyMedium" tone="success">
              Free
            </Text>
          </Row>

          <Divider style={styles.summaryDivider} />

          <Row justify="space-between">
            <Text variant="h4">Amount payable</Text>
            <Text variant="price">{formatCurrency(totals.payable)}</Text>
          </Row>

          <Text variant="caption" tone="muted" style={styles.summaryNote}>
            Pay after the service is done. Weekend and holiday rates, if any, are applied when you
            pick the service date.
          </Text>
        </Card>

        <Row gap={spacing.sm} align="center" style={styles.assurance}>
          <ShieldCheck size={16} color={colors.success} />
          <Text variant="caption" tone="secondary" style={styles.assuranceText}>
            Verified professionals, and a team you can call any time before the visit.
          </Text>
        </Row>

        <Button
          label="Clear cart"
          variant="ghost"
          size="sm"
          onPress={() => {
            clear();
            toast.info('Cart cleared.');
          }}
        />
      </ScrollView>

      <StickyFooter>
        <Row justify="space-between" align="center" style={styles.footerRow}>
          <View>
            <Text variant="caption" tone="muted">
              Amount payable
            </Text>
            <Text variant="priceLg">{formatCurrency(totals.payable)}</Text>
          </View>
          <Button
            label="Proceed to book"
            size="lg"
            onPress={() => router.push('/checkout')}
          />
        </Row>
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.base,
    padding: spacing.base,
  },
  itemsCard: {
    paddingHorizontal: spacing.base,
  },
  itemWrap: {
    // Divider sits flush with the card edge while rows keep their padding.
  },
  addMore: {
    borderStyle: 'dashed',
  },
  summaryCard: {
    gap: spacing.sm,
  },
  summaryRow: {
    marginTop: spacing.xs,
  },
  summaryDivider: {
    marginVertical: spacing.md,
  },
  summaryNote: {
    marginTop: spacing.sm,
  },
  assurance: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  assuranceText: {
    flex: 1,
  },
  footerRow: {
    gap: spacing.md,
  },
});
