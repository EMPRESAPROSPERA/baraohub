import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { MessageCircle, Phone, TrendingUp, Clock, Tag, Shield } from 'lucide-react';
import { useSellerAssignments } from '@/modules/crm/comercial/atendimento/hooks/useSellerAssignments';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { LeadNotifications } from '../LeadNotifications';
import styles from './SellerDashboard.module.css';

export const SellerDashboard = () => {
  const { myAssignment, canSeeAllInstances } = useSellerAssignments();
  const { integrations, metrics } = useWhatsAppIntegration();

  // Encontrar a integração atribuída ao vendedor
  const myIntegration = integrations?.find(i => i.instance_name === myAssignment?.instance_name);

  if (!myAssignment) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Você ainda não tem uma instância WhatsApp atribuída. 
              Entre em contato com o administrador para configurar seu acesso.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header do Vendedor */}
      <Card className={styles.headerCard}>
        <CardHeader>
          <CardTitle className={styles.headerTitle}>
            <div className={styles.headerTitleLeft}>
              <MessageCircle className={styles.headerIcon} />
              Dashboard do Vendedor - {myAssignment.seller_name}
            </div>
            <LeadNotifications />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={styles.infoGrid}>
            <div className={styles.infoSection}>
              <div className={styles.infoLabel}>Instância Atribuída</div>
              <div className={styles.instanceInfo}>
                <Badge variant={myIntegration?.is_connected ? "default" : "destructive"}>
                  {myAssignment.instance_name}
                </Badge>
                {myIntegration?.is_connected ? (
                  <span className={styles.statusConnected}>✅ Conectada</span>
                ) : (
                  <span className={styles.statusDisconnected}>❌ Desconectada</span>
                )}
              </div>
            </div>

            <div className={styles.infoSection}>
              <div className={styles.infoLabel}>Sua Tag</div>
              <Badge variant="outline" className="bg-green-50">
                <Tag className="h-3 w-3 mr-1" />
                {myAssignment.seller_tag}
              </Badge>
            </div>

            <div className={styles.infoSection}>
              <div className={styles.infoLabel}>Permissões</div>
              <div className={styles.permissionsContainer}>
                <Badge variant={myAssignment.is_active ? "default" : "secondary"} className="w-fit">
                  {myAssignment.is_active ? 'Ativo' : 'Inativo'}
                </Badge>
                {canSeeAllInstances && (
                  <Badge variant="outline" className="bg-blue-50 w-fit">
                    <Shield className="h-3 w-3 mr-1" />
                    Todas Instâncias
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Métricas do Vendedor */}
      {myIntegration?.is_connected && (
        <div className={styles.metricsGrid}>
          <Card className={styles.metricCard}>
            <CardHeader className={styles.metricHeader}>
              <CardTitle className={styles.metricTitle}>Conversas Hoje</CardTitle>
              <MessageCircle className={styles.metricIcon} />
            </CardHeader>
            <CardContent>
              <div className={styles.metricValue}>{metrics?.conversations_today || 0}</div>
              <p className={styles.metricDescription}>
                Da sua instância: {myAssignment.instance_name}
              </p>
            </CardContent>
          </Card>

          <Card className={styles.metricCard}>
            <CardHeader className={styles.metricHeader}>
              <CardTitle className={styles.metricTitle}>Mensagens Pendentes</CardTitle>
              <Clock className={styles.metricIcon} />
            </CardHeader>
            <CardContent>
              <div className={styles.metricValue}>{metrics?.messages_pending || 0}</div>
              <p className={styles.metricDescription}>
                Aguardando resposta
              </p>
            </CardContent>
          </Card>

          <Card className={styles.metricCard}>
            <CardHeader className={styles.metricHeader}>
              <CardTitle className={styles.metricTitle}>Taxa de Resposta</CardTitle>
              <TrendingUp className={styles.metricIcon} />
            </CardHeader>
            <CardContent>
              <div className={styles.metricValue}>{metrics?.response_rate || 0}%</div>
              <p className={styles.metricDescription}>
                Últimas 24 horas
              </p>
            </CardContent>
          </Card>

          <Card className={styles.metricCard}>
            <CardHeader className={styles.metricHeader}>
              <CardTitle className={styles.metricTitle}>Tempo Médio</CardTitle>
              <Clock className={styles.metricIcon} />
            </CardHeader>
            <CardContent>
              <div className={styles.metricValue}>{metrics?.avg_response_time_minutes || 0}min</div>
              <p className={styles.metricDescription}>
                Tempo de resposta
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Informações Importantes */}
      <Card className={styles.infoCard}>
        <CardHeader>
          <CardTitle>ℹ️ Como Funciona</CardTitle>
        </CardHeader>
        <CardContent className={styles.infoContent}>
          <div className={styles.sectionsGrid}>
            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>🎯 Suas Responsabilidades</h4>
              <ul className={styles.sectionList}>
                <li className={styles.sectionListItem}>• Você vê apenas conversas da sua instância atribuída</li>
                <li className={styles.sectionListItem}>• Quando responder, sua tag será adicionada automaticamente</li>
                <li className={styles.sectionListItem}>• Novos leads serão distribuídos para você automaticamente</li>
                <li className={styles.sectionListItem}>• Mantenha um bom tempo de resposta para melhorar métricas</li>
              </ul>
            </div>
            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>📊 Suas Métricas</h4>
              <ul className={styles.sectionList}>
                <li className={styles.sectionListItem}>• <strong>Conversas Hoje:</strong> Total de conversas atendidas</li>
                <li className={styles.sectionListItem}>• <strong>Mensagens Pendentes:</strong> Aguardando sua resposta</li>
                <li className={styles.sectionListItem}>• <strong>Taxa de Resposta:</strong> % de mensagens respondidas</li>
                <li className={styles.sectionListItem}>• <strong>Tempo Médio:</strong> Velocidade de resposta</li>
              </ul>
            </div>
          </div>

          {!myIntegration?.is_connected && (
            <Alert className={styles.disconnectedAlert}>
              <Phone className="h-4 w-4" />
              <AlertDescription>
                <strong>⚠️ Sua instância está desconectada!</strong><br />
                Entre em contato com o administrador para reativar a instância "{myAssignment.instance_name}".
                Você não receberá novos leads até que ela seja reconectada.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

