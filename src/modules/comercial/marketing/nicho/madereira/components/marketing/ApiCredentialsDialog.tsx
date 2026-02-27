
import { useState } from 'react';
import { useModalState } from '@/core/ui/hooks';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { AlertCircle, CheckCircle, ExternalLink, Eye, EyeOff, Loader2, Settings, Trash2 } from 'lucide-react';
import { useApiCredentials } from '@/modules/comercial/marketing/nicho/madereira/hooks/useApiCredentials';

export function ApiCredentialsDialog() {
  const { isOpen, open, close } = useModalState();
  const [showSecrets, setShowSecrets] = useState({
    meta: false,
    google: false
  });

  const {
    credentials,
    isLoading,
    getCredentials,
    saveCredentials,
    validateCredentials,
    deleteCredentials,
    isValidating,
    isSaving
  } = useApiCredentials();

  const metaCredentials = getCredentials('meta');
  const googleCredentials = getCredentials('google');

  const [formData, setFormData] = useState({
    meta: {
      accessToken: metaCredentials?.credentials.accessToken || '',
      appId: metaCredentials?.credentials.appId || '',
      accountId: metaCredentials?.credentials.accountId || ''
    },
    google: {
      clientId: googleCredentials?.credentials.clientId || '',
      clientSecret: googleCredentials?.credentials.clientSecret || '',
      customerId: googleCredentials?.credentials.customerId || '',
      developerToken: googleCredentials?.credentials.developerToken || ''
    }
  });

  const handleSaveMeta = async () => {
    await saveCredentials.mutateAsync({
      platform: 'meta',
      credentials: {
        accessToken: formData.meta.accessToken,
        appId: formData.meta.appId,
        accountId: formData.meta.accountId
      }
    });
  };

  const handleSaveGoogle = async () => {
    await saveCredentials.mutateAsync({
      platform: 'google',
      credentials: {
        clientId: formData.google.clientId,
        clientSecret: formData.google.clientSecret,
        customerId: formData.google.customerId,
        developerToken: formData.google.developerToken
      }
    });
  };

  const handleValidate = async (platform: 'meta' | 'google') => {
    await validateCredentials.mutateAsync(platform);
  };

  const handleDelete = async (platform: 'meta' | 'google') => {
    if (confirm(`Tem certeza que deseja remover as credenciais ${platform === 'meta' ? 'Meta' : 'Google'}?`)) {
      await deleteCredentials.mutateAsync(platform);
      // Reset form data
      if (platform === 'meta') {
        setFormData(prev => ({
          ...prev,
          meta: { accessToken: '', appId: '', accountId: '' }
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          google: { clientId: '', clientSecret: '', customerId: '', developerToken: '' }
        }));
      }
    }
  };

  const updateMetaField = (field: keyof typeof formData.meta, value: string) => {
    setFormData(prev => ({
      ...prev,
      meta: { ...prev.meta, [field]: value }
    }));
  };

  const updateGoogleField = (field: keyof typeof formData.google, value: string) => {
    setFormData(prev => ({
      ...prev,
      google: { ...prev.google, [field]: value }
    }));
  };

  const getValidationStatus = (platform: 'meta' | 'google') => {
    const creds = getCredentials(platform);
    if (!creds) return null;
    
    return creds.validation_status;
  };

  const getStatusBadge = (platform: 'meta' | 'google') => {
    const status = getValidationStatus(platform);
    if (!status) return null;

    const statusConfig = {
      valid: { variant: 'default' as const, icon: CheckCircle, text: 'Válida' },
      invalid: { variant: 'destructive' as const, icon: AlertCircle, text: 'Inválida' },
      expired: { variant: 'secondary' as const, icon: AlertCircle, text: 'Expirada' },
      pending: { variant: 'outline' as const, icon: Loader2, text: 'Pendente' }
    };

    const config = statusConfig[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="ml-2">
        <Icon className="w-3 h-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(newOpen) => newOpen ? open() : close()}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4 mr-2" />
          Configurar APIs
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configurar Credenciais de API</DialogTitle>
          <DialogDescription>
            Configure as credenciais para sincronizar dados do Meta Ads e Google Ads
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <Tabs defaultValue="meta" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="meta" className="flex items-center gap-2">
                Meta Ads
                {getStatusBadge('meta')}
              </TabsTrigger>
              <TabsTrigger value="google" className="flex items-center gap-2">
                Google Ads
                {getStatusBadge('google')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="meta" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Meta Ads API
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => window.open('https://developers.facebook.com/docs/marketing-api/get-started', '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </CardTitle>
                  <CardDescription>
                    Configure suas credenciais do Meta Business para importar dados do Facebook e Instagram Ads
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="meta-app-id">App ID</Label>
                    <Input
                      id="meta-app-id"
                      placeholder="Digite o App ID do Meta Business"
                      value={formData.meta.appId}
                      onChange={(e) => updateMetaField('appId', e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="meta-account-id">Account ID</Label>
                    <Input
                      id="meta-account-id"
                      placeholder="act_1234567890"
                      value={formData.meta.accountId}
                      onChange={(e) => updateMetaField('accountId', e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="meta-access-token">Access Token</Label>
                    <div className="relative">
                      <Input
                        id="meta-access-token"
                        type={showSecrets.meta ? "text" : "password"}
                        placeholder="Digite o token de acesso"
                        value={formData.meta.accessToken}
                        onChange={(e) => updateMetaField('accessToken', e.target.value)}
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowSecrets(prev => ({ ...prev, meta: !prev.meta }))}
                      >
                        {showSecrets.meta ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSaveMeta}
                      disabled={isSaving || !formData.meta.accessToken || !formData.meta.appId || !formData.meta.accountId}
                    >
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Salvar
                    </Button>
                    
                    {metaCredentials && (
                      <>
                        <Button 
                          variant="outline"
                          onClick={() => handleValidate('meta')}
                          disabled={isValidating}
                        >
                          {isValidating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                          Testar
                        </Button>
                        
                        <Button 
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete('meta')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="google" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Google Ads API
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => window.open('https://developers.google.com/google-ads/api/docs/get-started', '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </CardTitle>
                  <CardDescription>
                    Configure suas credenciais do Google Ads para importar dados de campanhas do Google
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="google-client-id">Client ID</Label>
                    <Input
                      id="google-client-id"
                      placeholder="Digite o Client ID do Google Cloud"
                      value={formData.google.clientId}
                      onChange={(e) => updateGoogleField('clientId', e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="google-client-secret">Client Secret</Label>
                    <div className="relative">
                      <Input
                        id="google-client-secret"
                        type={showSecrets.google ? "text" : "password"}
                        placeholder="Digite o Client Secret"
                        value={formData.google.clientSecret}
                        onChange={(e) => updateGoogleField('clientSecret', e.target.value)}
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowSecrets(prev => ({ ...prev, google: !prev.google }))}
                      >
                        {showSecrets.google ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="google-customer-id">Customer ID</Label>
                    <Input
                      id="google-customer-id"
                      placeholder="123-456-7890"
                      value={formData.google.customerId}
                      onChange={(e) => updateGoogleField('customerId', e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="google-developer-token">Developer Token</Label>
                    <Input
                      id="google-developer-token"
                      type={showSecrets.google ? "text" : "password"}
                      placeholder="Digite o Developer Token"
                      value={formData.google.developerToken}
                      onChange={(e) => updateGoogleField('developerToken', e.target.value)}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSaveGoogle}
                      disabled={isSaving || !formData.google.clientId || !formData.google.clientSecret}
                    >
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Salvar
                    </Button>
                    
                    {googleCredentials && (
                      <>
                        <Button 
                          variant="outline"
                          onClick={() => handleValidate('google')}
                          disabled={isValidating}
                        >
                          {isValidating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                          Testar
                        </Button>
                        
                        <Button 
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete('google')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
