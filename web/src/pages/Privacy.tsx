import { Link } from 'react-router-dom'
import { LegalPage, Section } from '../components/LegalPage'
import { CONTACT_EMAIL, CONTROLLER } from '../lib/legal'

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

export function Privacy() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="Este texto explica, sem rodeios, quais dados o Retratto usa, para quê, com quem eles são compartilhados e por quanto tempo ficam guardados."
    >
      <Section title="Quem cuida dos seus dados">
        <p>
          O Retratto é mantido por {CONTROLLER}, responsável (controlador) pelos dados pessoais tratados no serviço, nos termos da Lei Geral
          de Proteção de Dados (Lei 13.709/2018). Para qualquer assunto de privacidade, escreva para <Mail />.
        </p>
      </Section>

      <Section title="Quais dados usamos">
        <ul>
          <li><b>Dados da conta:</b> nome e e-mail. Se você criar conta com senha, guardamos só uma versão criptografada dela (hash), nunca a senha em si. Se entrar com o Google, recebemos do Google seu nome, e-mail e um identificador da conta.</li>
          <li><b>Selfies:</b> as fotos que você envia para gerar os retratos.</li>
          <li><b>Fotos geradas:</b> os retratos criados a partir das suas selfies.</li>
          <li><b>Uso do serviço:</b> saldo de créditos, data das fotos geradas e registros técnicos de acesso (como endereço IP e horário), mantidos pela hospedagem para segurança e funcionamento.</li>
          <li><b>Compras:</b> pacote, valor, data e situação de cada pagamento por Pix. Os dados do pagamento em si (banco, nome e CPF de quem pagou) ficam com o Mercado Pago, não com a gente.</li>
          <li><b>Controle da foto grátis:</b> uma versão cifrada (hash) do seu e-mail, do endereço IP e de um identificador aleatório que o site guarda no seu navegador. Não guardamos o e-mail nem o IP em si nesse registro. Ele serve só para dar uma foto grátis por pessoa.</li>
        </ul>
        <p>Suas selfies e fotos contêm o seu rosto. A LGPD pode considerar esse tipo de dado como sensível, por isso só usamos as selfies com a sua autorização expressa, dada no momento de gerar as fotos.</p>
      </Section>

      <Section title="Para que usamos">
        <ul>
          <li>Criar e manter a sua conta e permitir que você entre nela (execução do contrato, art. 7º, V).</li>
          <li>Gerar os retratos que você pediu a partir das suas selfies (consentimento, art. 11, I).</li>
          <li>Controlar créditos, evitar abuso e manter o serviço seguro (legítimo interesse e execução do contrato).</li>
        </ul>
        <p>Não vendemos seus dados, não usamos suas fotos em anúncios ou exemplos e não usamos suas fotos para treinar inteligência artificial. As pessoas que aparecem nos exemplos do site são fictícias, criadas por IA.</p>
      </Section>

      <Section title="Com quem compartilhamos">
        <p>Para o Retratto funcionar, alguns dados passam por empresas que prestam serviço para nós:</p>
        <ul>
          <li><b>Google (API Gemini):</b> recebe as selfies e devolve os retratos gerados. Usamos a modalidade paga da API, na qual o Google informa que não usa o conteúdo enviado para treinar seus modelos; ele pode manter os dados por tempo limitado apenas para detectar abuso.</li>
          <li><b>Google (login):</b> se você escolher entrar com o Google.</li>
          <li><b>Google (Gmail):</b> envia o código de confirmação para o seu e-mail.</li>
          <li><b>Mercado Pago:</b> processa os pagamentos por Pix. Recebe seu nome, seu e-mail e o valor da compra.</li>
          <li><b>Render:</b> hospeda o servidor do Retratto.</li>
          <li><b>Supabase:</b> hospeda o banco de dados com sua conta e as fotos geradas.</li>
          <li><b>GitHub Pages:</b> hospeda as páginas do site.</li>
        </ul>
        <p>
          Esses serviços ficam fora do Brasil, principalmente nos Estados Unidos. A transferência internacional é feita para cumprir o serviço
          que você pediu e, no caso das selfies, com o seu consentimento (art. 33 da LGPD). Também podemos compartilhar dados quando a lei ou
          uma ordem judicial exigir.
        </p>
      </Section>

      <Section title="Por quanto tempo guardamos">
        <ul>
          <li><b>Selfies:</b> não são gravadas. Ficam só na memória do servidor durante a geração e são descartadas assim que ela termina.</li>
          <li><b>Fotos geradas:</b> ficam disponíveis por 48 horas e depois são apagadas automaticamente. Você pode apagar cada uma antes disso.</li>
          <li><b>Conta:</b> enquanto ela existir. Ao excluir a conta, ela e todas as fotos são apagadas na hora.</li>
          <li><b>Compras:</b> por 5 anos, mesmo depois que a conta é excluída, porque a lei exige guardar os registros de venda (cumprimento de obrigação legal, art. 7º, II). Depois da exclusão, o registro não fica mais ligado a você.</li>
          <li><b>Controle da foto grátis:</b> fica guardado mesmo depois que a conta é excluída, para que a mesma pessoa não receba outra foto grátis. Ele não contém seu e-mail nem seu IP, só a versão cifrada deles.</li>
          <li><b>Registros técnicos de acesso:</b> pelo prazo de retenção da hospedagem e, quando a lei exigir, por até 6 meses (Marco Civil da Internet, art. 15).</li>
        </ul>
      </Section>

      <Section title="Seus direitos">
        <p>Pela LGPD (art. 18), você pode a qualquer momento:</p>
        <ul>
          <li>confirmar se tratamos seus dados e pedir acesso a eles;</li>
          <li>corrigir dados incompletos ou errados;</li>
          <li>pedir a exclusão dos dados e retirar o consentimento;</li>
          <li>pedir informações sobre com quem compartilhamos seus dados;</li>
          <li>pedir a portabilidade dos dados.</li>
        </ul>
        <p>
          Você mesmo pode apagar fotos em <Link to="/fotos">Minhas fotos</Link> e excluir a conta no menu da sua conta, no topo da página. Para os outros pedidos, escreva para <Mail />.
          Respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </Section>

      <Section title="Cookies e armazenamento no navegador">
        <p>
          O Retratto não usa cookies de publicidade nem de rastreamento. Para manter você conectado, guardamos uma chave de acesso no
          armazenamento local do seu navegador, que é apagada quando você sai da conta, e um identificador aleatório do aparelho, usado só no controle da foto grátis. As fontes do site são carregadas do Google Fonts, o
          que envia ao Google o endereço IP do seu navegador.
        </p>
      </Section>

      <Section title="Segurança">
        <p>
          Toda a comunicação usa conexão criptografada (HTTPS), senhas são guardadas com hash e cada pessoa só acessa as próprias fotos. Nenhum
          sistema é 100% seguro: se acontecer um incidente que possa trazer risco para você, avisaremos você e a ANPD, como manda a lei.
        </p>
      </Section>

      <Section title="Idade mínima">
        <p>O Retratto é para maiores de 18 anos. Não envie fotos de crianças ou adolescentes.</p>
      </Section>

      <Section title="Mudanças nesta política">
        <p>Se esta política mudar, a data no topo será atualizada. Mudanças importantes serão avisadas no site antes de valerem.</p>
      </Section>
    </LegalPage>
  )
}
