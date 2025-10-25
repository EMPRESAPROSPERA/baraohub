import React, { useState } from "react";
import { useInstanceInfo } from "../hooks/useInstanceInfo";
import { useMessages } from "../hooks/useMessages";
import { useSendMessage } from "../hooks/useSendMessage";
import { InstancePanel } from "../components/InstancePanel";

export function InstancePage() {
  const [instance, setInstance] = useState("MINHA_INSTANCIA");
  const [phoneNumber, setPhoneNumber] = useState("5511999999999");
  const [message, setMessage] = useState("Olá 👋");

  const { data: info, isLoading: lInfo, error: eInfo } = useInstanceInfo(instance);
  
  const { data: messages, isLoading: lMsg } = useMessages(
    instance, 
    {
      where: {
        key: {
          remoteJid: `${phoneNumber}@s.whatsapp.net`
        }
      },
      limit: 50
    }
  );
  
  const sendMessage = useSendMessage();

  const handleSendMessage = () => {
    sendMessage.mutate({
      instance,
      to: phoneNumber,
      message,
    });
  };

  return (
    <div style={{ padding: 16 }} className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Evolution API • Instância</h1>

      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-1">Nome da Instância:</label>
          <input
            value={instance}
            onChange={(e) => setInstance(e.target.value)}
            placeholder="Nome da instância"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Número do Telefone:</label>
          <input
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="5511999999999"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Mensagem:</label>
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Digite sua mensagem"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Informações da Instância */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-3">Informações da Instância</h2>
        {lInfo ? (
          <p className="text-muted-foreground dark:text-muted-foreground/80">Carregando info…</p>
        ) : eInfo ? (
          <p className="text-red-600">Erro ao carregar informações</p>
        ) : (
          <InstancePanel info={info} />
        )}
      </div>

      <hr className="my-6" />

      {/* Envio de Mensagem */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-3">Enviar Mensagem</h2>
        <button
          onClick={handleSendMessage}
          disabled={sendMessage.isPending}
          className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-4 py-2 rounded-md font-medium"
        >
          {sendMessage.isPending ? "Enviando…" : "Enviar mensagem"}
        </button>

        {sendMessage.isPending && <p className="text-blue-600 mt-2">Enviando…</p>}
        {sendMessage.isError && (
          <p className="text-red-600 mt-2">Falha ao enviar: {sendMessage.error?.message}</p>
        )}
        {sendMessage.isSuccess && <p className="text-green-600 mt-2">Enviado!</p>}
      </div>

      <hr className="my-6" />

      {/* Mensagens */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Mensagens</h2>
        {lMsg ? (
          <p className="text-muted-foreground dark:text-muted-foreground/80">Carregando mensagens…</p>
        ) : (
          <pre className="bg-muted/50 dark:bg-muted/30 p-4 rounded-md overflow-auto text-sm">
            {JSON.stringify(messages, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
