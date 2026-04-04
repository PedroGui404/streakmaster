import { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

type PlanType = "mensal" | "anual";

export default function PremiumScreen() {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<PlanType>("mensal");

  const closeWithSuccess = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>StreakMaster Pro</Text>
        <Text style={styles.heroSubtitle}>
          Desbloqueie recursos avancados para evoluir seus habitos.
        </Text>
      </View>

      <View style={styles.benefitsCard}>
        <Text style={styles.sectionTitle}>Beneficios Pro</Text>
        <Text style={styles.benefitItem}>- Objetivos ilimitados (gratis: ate 2)</Text>
        <Text style={styles.benefitItem}>- Icones exclusivos</Text>
      </View>

      <View style={styles.plansRow}>
        <Pressable
          style={[
            styles.planCard,
            selectedPlan === "mensal" && styles.planCardSelected,
          ]}
          onPress={() => setSelectedPlan("mensal")}
        >
          <Text style={styles.planTitle}>Mensal</Text>
          <Text style={styles.planPrice}>R$ 9,90</Text>
          <Text style={styles.planHint}>cobranca mensal</Text>
        </Pressable>

        <Pressable
          style={[
            styles.planCard,
            selectedPlan === "anual" && styles.planCardSelected,
          ]}
          onPress={() => setSelectedPlan("anual")}
        >
          <Text style={styles.planTitle}>Anual</Text>
          <Text style={styles.planPrice}>R$ 79,90</Text>
          <Text style={styles.planHint}>melhor custo-beneficio</Text>
        </Pressable>
      </View>

      <Pressable style={styles.subscribeButton} onPress={closeWithSuccess}>
        <Text style={styles.subscribeText}>
          Assinar {selectedPlan === "mensal" ? "Mensal" : "Anual"}
        </Text>
      </Pressable>

      <Pressable style={styles.closeButton} onPress={() => router.back()}>
        <Text style={styles.closeText}>Agora nao</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  heroCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  heroTitle: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 8,
  },
  heroSubtitle: {
    color: "#D1D5DB",
    fontSize: 14,
    lineHeight: 20,
  },
  benefitsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectionTitle: {
    color: "#111827",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
  },
  benefitItem: {
    color: "#374151",
    fontSize: 14,
    marginBottom: 6,
  },
  plansRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  planCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  planCardSelected: {
    borderColor: "#2563EB",
    backgroundColor: "#EFF6FF",
  },
  planTitle: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
  },
  planPrice: {
    color: "#111827",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 4,
  },
  planHint: {
    color: "#6B7280",
    fontSize: 12,
  },
  subscribeButton: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 14,
  },
  subscribeText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  closeButton: {
    marginTop: 12,
    alignItems: "center",
    paddingVertical: 10,
  },
  closeText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "600",
  },
});
