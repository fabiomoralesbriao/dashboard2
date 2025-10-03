import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Send, MessageCircle, CheckCircle, TrendingUp } from 'lucide-react';

// Configuração do Supabase
const SUPABASE_URL = 'https://ziqjyovobfttriebiiif.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InppcWp5b3ZvYmZ0dHJpZWJpaWlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODg0MzcsImV4cCI6MjA3MzM2NDQzN30.UY9Z87EPITcU6pBrRVPZHw_6VFZJbhKJroz1CKpxbrQ';

// Função para criar cliente Supabase usando fetch API
const createSupabaseClient = (url, key) => {
  return {
    from: (table) => ({
      select: async (columns = '*') => {
        try {
          const response = await fetch(`${url}/rest/v1/${table}?select=${columns}`, {
            headers: {
              'apikey': key,
              'Authorization': `Bearer ${key}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          const data = await response.json();
          return { data, error: null };
        } catch (error) {
          return { data: null, error };
        }
      }
    })
  };
};

const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    totalDisparos: 0,
    primeiraResposta: 0,
    percentualResposta: 0,
    percentualQualificados: 0
  });
  
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    carregarDados();
    
    // Atualizar a cada 30 segundos
    const interval = setInterval(carregarDados, 30000);
    return () => clearInterval(interval);
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Criar cliente Supabase
      const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      
      // Buscar dados da tabela
      const { data, error: fetchError } = await supabase
        .from('disparos')
        .select('*');

      if (fetchError) {
        console.error('Erro ao buscar dados:', fetchError);
        throw fetchError;
      }

      console.log('Dados recebidos do Supabase:', data);
      console.log('Total de registros:', data?.length);

      if (data && data.length > 0) {
        calcularMetricas(data);
        setError(null);
      } else {
        throw new Error('Nenhum dado encontrado na tabela');
      }
      
    } catch (err) {
      console.error('Erro completo:', err);
      setError(err.message);
      // Dados de exemplo para demonstração
      gerarDadosDemo();
    } finally {
      setLoading(false);
    }
  };

  const calcularMetricas = (data) => {
    console.log('Calculando métricas com:', data);
    
    const total = data.length;
    const comResposta = data.filter(d => d.primeira_resposta === true).length;
    const qualificados = data.filter(d => d.atendimento_finalizado === true).length;
    
    console.log('Total:', total);
    console.log('Com resposta:', comResposta);
    console.log('Qualificados:', qualificados);
    
    setMetrics({
      totalDisparos: total,
      primeiraResposta: comResposta,
      percentualResposta: total > 0 ? ((comResposta / total) * 100).toFixed(1) : 0,
      percentualQualificados: total > 0 ? ((qualificados / total) * 100).toFixed(1) : 0
    });

    // Gerar histórico para gráficos
    gerarHistorico(data);
  };

  const gerarHistorico = (data) => {
    // Agrupar por data
    const grouped = data.reduce((acc, item) => {
      const date = new Date(item.created_at).toLocaleDateString('pt-BR');
      if (!acc[date]) {
        acc[date] = { date, disparos: 0, respostas: 0, qualificados: 0 };
      }
      acc[date].disparos++;
      if (item.primeira_resposta) acc[date].respostas++;
      if (item.atendimento_finalizado) acc[date].qualificados++;
      return acc;
    }, {});

    setHistorico(Object.values(grouped).slice(-7));
  };

  const gerarDadosDemo = () => {
    // Dados de demonstração
    setMetrics({
      totalDisparos: 1250,
      primeiraResposta: 847,
      percentualResposta: 67.8,
      percentualQualificados: 23.4
    });

    const demo = [
      { date: '27/09', disparos: 180, respostas: 125, qualificados: 45 },
      { date: '28/09', disparos: 165, respostas: 110, qualificados: 38 },
      { date: '29/09', disparos: 195, respostas: 135, qualificados: 52 },
      { date: '30/09', disparos: 210, respostas: 145, qualificados: 48 },
      { date: '01/10', disparos: 175, respostas: 118, qualificados: 41 },
      { date: '02/10', disparos: 185, respostas: 124, qualificados: 44 },
      { date: 'Hoje', disparos: 140, respostas: 90, qualificados: 25 }
    ];
    setHistorico(demo);
  };

  const MetricCard = ({ title, value, subtitle, icon: Icon, color, trend }) => (
    <div className="bg-white rounded-xl shadow-lg p-6 border-l-4" style={{ borderColor: color }}>
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg`} style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
        {trend && (
          <div className="flex items-center text-green-600 text-sm font-semibold">
            <TrendingUp className="w-4 h-4 mr-1" />
            {trend}
          </div>
        )}
      </div>
      <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900 mb-1">{value}</p>
      {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
    </div>
  );

  const pieData = [
    { name: 'Com Resposta', value: parseFloat(metrics.percentualResposta) },
    { name: 'Sem Resposta', value: 100 - parseFloat(metrics.percentualResposta) }
  ];

  const COLORS = ['#10b981', '#e5e7eb'];

  if (loading && historico.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-16 h-16 text-blue-600 animate-pulse mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Carregando métricas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard - Agente IA</h1>
          <p className="text-gray-600">Acompanhamento em tempo real dos disparos em massa</p>
          {error && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-yellow-800 text-sm">
                ⚠️ Usando dados de demonstração. Configure o Supabase para ver dados reais.
              </p>
            </div>
          )}
        </div>

        {/* Cards de Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total de Disparos"
            value={metrics.totalDisparos.toLocaleString()}
            icon={Send}
            color="#3b82f6"
            trend="+12%"
          />
          <MetricCard
            title="1ª Resposta"
            value={metrics.primeiraResposta.toLocaleString()}
            subtitle={`${metrics.percentualResposta}% do total`}
            icon={MessageCircle}
            color="#10b981"
            trend="+8%"
          />
          <MetricCard
            title="Taxa de Resposta"
            value={`${metrics.percentualResposta}%`}
            subtitle="Engajamento inicial"
            icon={Activity}
            color="#8b5cf6"
          />
          <MetricCard
            title="Taxa de Qualificação"
            value={`${metrics.percentualQualificados}%`}
            subtitle="Atendimentos finalizados"
            icon={CheckCircle}
            color="#f59e0b"
          />
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Gráfico de Linha */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Histórico de Disparos (7 dias)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={historico}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="disparos" stroke="#3b82f6" strokeWidth={2} name="Disparos" />
                <Line type="monotone" dataKey="respostas" stroke="#10b981" strokeWidth={2} name="Respostas" />
                <Line type="monotone" dataKey="qualificados" stroke="#f59e0b" strokeWidth={2} name="Qualificados" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfico de Pizza */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Taxa de Resposta</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Barras */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Comparativo Diário</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={historico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="disparos" fill="#3b82f6" name="Disparos" />
              <Bar dataKey="respostas" fill="#10b981" name="Respostas" />
              <Bar dataKey="qualificados" fill="#f59e0b" name="Qualificados" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Footer com instruções */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">📋 Configuração do Supabase</h3>
          <div className="text-gray-700 space-y-2 text-sm">
            <p><strong>1.</strong> Crie uma tabela no Supabase chamada <code className="bg-gray-100 px-2 py-1 rounded">disparos</code></p>
            <p><strong>2.</strong> Adicione as colunas: <code className="bg-gray-100 px-2 py-1 rounded">id</code>, <code className="bg-gray-100 px-2 py-1 rounded">created_at</code>, <code className="bg-gray-100 px-2 py-1 rounded">primeira_resposta</code> (boolean), <code className="bg-gray-100 px-2 py-1 rounded">atendimento_finalizado</code> (boolean)</p>
            <p><strong>3.</strong> Substitua as credenciais no início do código com sua URL e chave do Supabase</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;