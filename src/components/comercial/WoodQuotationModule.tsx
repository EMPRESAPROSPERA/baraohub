import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, FileText, Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { PaymentTermsSelect } from "./PaymentTermsSelect";

interface WoodItem {
  id?: string;
  code: string;
  essence: string;
  type: string;
  caliber: string;
  price: number;
  quantity: number;
  total: number;
}

interface Customer {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  customer_type: string;
}

const ESSENCES = ["Cambará", "Garapeira", "Cedrinho", "Pinus", "Eucalipto"];
const WOOD_TYPES = ["Caibro", "Viga", "Prancha", "Quadrado", "Forro", "Deck", "Eucalipto Tratado", "Pinus"];
const CALIBERS = ["0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5", "4,0", "4,5", "5,0", "5,5", "6,0", "6,5", "7,0", "7,5", "8,0", "8,5", "9,0"];

export function WoodQuotationModule() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  
  const [quotationForm, setQuotationForm] = useState({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    valid_until: "",
    payment_terms: "",
    notes: "",
  });

  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    document: "",
    phone: "",
    email: "",
    customer_type: "PF" as "PF" | "PJ",
  });

  const [items, setItems] = useState<WoodItem[]>([]);
  const [currentItem, setCurrentItem] = useState<WoodItem>({
    code: "",
    essence: "",
    type: "",
    caliber: "",
    price: 0,
    quantity: 1,
    total: 0,
  });

  const { data: userCompany } = useQuery({
    queryKey: ["userCompany"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from("profiles")
        .select("company_id")
        .eq("user_id", user?.id)
        .single();
      return profile?.company_id;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("company_id", userCompany)
        .order("name");
      if (error) throw error;
      return data as Customer[];
    },
    enabled: !!userCompany,
  });

  // Buscar produtos do estoque para preencher bitolas e preços
  const { data: products = [] } = useQuery({
    queryKey: ["wood-products", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("company_id", userCompany)
        .gt("stock_quantity", 0); // Apenas produtos com estoque
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany,
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      const { data, error } = await supabase
        .from("customers")
        .insert([{ ...customerData, company_id: userCompany }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setQuotationForm({
        ...quotationForm,
        customer_id: data.id,
        customer_name: data.name,
        customer_phone: data.phone,
      });
      setSelectedCustomerId(data.id);
      setIsCustomerDialogOpen(false);
      toast({ title: "Cliente cadastrado com sucesso!" });
    },
  });

  const createQuoteMutation = useMutation({
    mutationFn: async () => {
      const total = items.reduce((sum, item) => sum + item.total, 0);
      const { data: quote, error: quoteError } = await supabase
        .from("quotes")
        .insert([{
          company_id: userCompany,
          customer_id: quotationForm.customer_id || null,
          customer_name: quotationForm.customer_name,
          customer_phone: quotationForm.customer_phone,
          total_value: total,
          valid_until: quotationForm.valid_until,
          payment_terms: quotationForm.payment_terms,
          notes: quotationForm.notes,
          status: "pending",
        }])
        .select()
        .single();

      if (quoteError) throw quoteError;

      const quoteItems = items.map((item) => ({
        quote_id: quote.id,
        product_code: item.code,
        product_name: `${item.essence} - ${item.type} - ${item.caliber}`,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.total,
      }));

      const { error: itemsError } = await supabase
        .from("quote_items" as any)
        .insert(quoteItems as any);

      if (itemsError) throw itemsError;
      return quote;
    },
    onSuccess: () => {
      toast({ title: "Orçamento criado com sucesso!" });
      setQuotationForm({
        customer_id: "",
        customer_name: "",
        customer_phone: "",
        valid_until: "",
        payment_terms: "",
        notes: "",
      });
      setItems([]);
      setIsDialogOpen(false);
    },
  });

  // Filtrar bitolas disponíveis baseado em essência e tipo selecionados
  const availableCalibers = products
    .filter((p) => {
      // Assumindo que o nome do produto segue o padrão "Essência - Tipo - Bitola"
      // ou que temos campos específicos
      const nameParts = p.name?.split(" - ") || [];
      const matchEssence = !currentItem.essence || nameParts[0] === currentItem.essence;
      const matchType = !currentItem.type || nameParts[1] === currentItem.type;
      return matchEssence && matchType;
    })
    .map((p) => {
      const nameParts = p.name?.split(" - ") || [];
      return {
        caliber: nameParts[2] || "",
        price: p.price || 0,
        code: p.sku || p.id,
      };
    })
    .filter((item) => item.caliber);

  // Atualizar preço automaticamente quando selecionar bitola
  const handleCaliberChange = (caliber: string) => {
    const selectedProduct = availableCalibers.find((c) => c.caliber === caliber);
    if (selectedProduct) {
      const total = (selectedProduct.price || 0) * currentItem.quantity;
      setCurrentItem({
        ...currentItem,
        caliber,
        code: selectedProduct.code,
        price: selectedProduct.price || 0,
        total,
      });
    } else {
      setCurrentItem({ ...currentItem, caliber });
    }
  };

  // Atualizar total quando quantidade mudar
  const handleQuantityChange = (quantity: number) => {
    const total = currentItem.price * quantity;
    setCurrentItem({ ...currentItem, quantity, total });
  };

  const addItem = () => {
    if (!currentItem.code || !currentItem.essence || !currentItem.type || !currentItem.caliber || currentItem.price <= 0) {
      toast({ title: "Preencha todos os campos do item", variant: "destructive" });
      return;
    }

    const total = currentItem.price * currentItem.quantity;
    setItems([...items, { ...currentItem, total }]);
    setCurrentItem({
      code: "",
      essence: "",
      type: "",
      caliber: "",
      price: 0,
      quantity: 1,
      total: 0,
    });
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSelectCustomer = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      setSelectedCustomerId(customerId);
      setQuotationForm({
        ...quotationForm,
        customer_id: customer.id,
        customer_name: customer.name,
        customer_phone: customer.phone,
      });
    }
    setCustomerSearchOpen(false);
  };

  const handleCreateCustomer = () => {
    if (!newCustomerForm.name || !newCustomerForm.phone) {
      toast({ title: "Preencha os campos obrigatórios", variant: "destructive" });
      return;
    }
    createCustomerMutation.mutate(newCustomerForm);
  };

  const totalQuotation = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Orçamentos de Madeira</CardTitle>
        </CardHeader>
        <CardContent>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Novo Orçamento de Madeira
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Criar Orçamento de Madeira</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Cliente *</Label>
                    <div className="flex gap-2">
                      <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={customerSearchOpen}
                            className="flex-1 justify-between"
                          >
                            {selectedCustomerId
                              ? customers.find((c) => c.id === selectedCustomerId)?.name
                              : "Selecione o cliente..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0">
                          <Command>
                            <CommandInput placeholder="Buscar cliente..." />
                            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                            <CommandGroup>
                              {customers.map((customer) => (
                                <CommandItem
                                  key={customer.id}
                                  value={customer.name}
                                  onSelect={() => handleSelectCustomer(customer.id)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedCustomerId === customer.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {customer.name} - {customer.phone}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="icon">
                            <UserPlus className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Tipo de Cliente</Label>
                              <Select
                                value={newCustomerForm.customer_type}
                                onValueChange={(value: "PF" | "PJ") =>
                                  setNewCustomerForm({ ...newCustomerForm, customer_type: value })
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="PF">Pessoa Física</SelectItem>
                                  <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Nome *</Label>
                              <Input
                                value={newCustomerForm.name}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, name: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>{newCustomerForm.customer_type === "PF" ? "CPF" : "CNPJ"}</Label>
                              <Input
                                value={newCustomerForm.document}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, document: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Telefone *</Label>
                              <Input
                                value={newCustomerForm.phone}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input
                                type="email"
                                value={newCustomerForm.email}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, email: e.target.value })
                                }
                              />
                            </div>
                            <Button onClick={handleCreateCustomer} className="w-full">
                              Cadastrar Cliente
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Telefone</Label>
                    <Input
                      value={quotationForm.customer_phone}
                      onChange={(e) =>
                        setQuotationForm({ ...quotationForm, customer_phone: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Válido até</Label>
                    <Input
                      type="date"
                      value={quotationForm.valid_until}
                      onChange={(e) =>
                        setQuotationForm({ ...quotationForm, valid_until: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Condições de Pagamento</Label>
                    <PaymentTermsSelect
                      value={quotationForm.payment_terms}
                      onValueChange={(value) =>
                        setQuotationForm({ ...quotationForm, payment_terms: value })
                      }
                      companyId={userCompany}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Input
                    value={quotationForm.notes}
                    onChange={(e) =>
                      setQuotationForm({ ...quotationForm, notes: e.target.value })
                    }
                  />
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-4">Adicionar Item</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Código *</Label>
                      <Input
                        value={currentItem.code}
                        onChange={(e) => setCurrentItem({ ...currentItem, code: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Essência *</Label>
                      <Select
                        value={currentItem.essence}
                        onValueChange={(value) => setCurrentItem({ ...currentItem, essence: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {ESSENCES.map((essence) => (
                            <SelectItem key={essence} value={essence}>
                              {essence}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Tipo *</Label>
                      <Select
                        value={currentItem.type}
                        onValueChange={(value) => setCurrentItem({ ...currentItem, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {WOOD_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Bitola *</Label>
                      <Select
                        value={currentItem.caliber}
                        onValueChange={handleCaliberChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableCalibers.length > 0 ? (
                            availableCalibers.map((item) => (
                              <SelectItem key={item.caliber} value={item.caliber}>
                                {item.caliber}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-stock" disabled>
                              {currentItem.essence && currentItem.type
                                ? "Sem estoque disponível"
                                : "Selecione essência e tipo primeiro"}
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Quantidade *</Label>
                      <Input
                        type="number"
                        min="1"
                        value={currentItem.quantity}
                        onChange={(e) => handleQuantityChange(parseFloat(e.target.value) || 1)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Preço Unitário (R$) *</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={currentItem.price}
                        readOnly
                        className="bg-muted"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Preço Total (R$)</Label>
                      <Input
                        type="number"
                        value={currentItem.total.toFixed(2)}
                        readOnly
                        className="bg-muted font-semibold"
                      />
                    </div>
                  </div>

                  <Button onClick={addItem} className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Item
                  </Button>
                </div>

                {items.length > 0 && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-4">Itens do Orçamento</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Código</TableHead>
                          <TableHead>Essência</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Bitola</TableHead>
                          <TableHead>Qtd</TableHead>
                          <TableHead>Preço Unit.</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.code}</TableCell>
                            <TableCell>{item.essence}</TableCell>
                            <TableCell>{item.type}</TableCell>
                            <TableCell>{item.caliber}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>R$ {item.price.toFixed(2)}</TableCell>
                            <TableCell>R$ {item.total.toFixed(2)}</TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="text-right mt-4">
                      <p className="text-lg font-semibold">
                        Total: R$ {totalQuotation.toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  onClick={() => createQuoteMutation.mutate()}
                  disabled={items.length === 0 || !quotationForm.customer_name}
                  className="w-full"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Criar Orçamento
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
