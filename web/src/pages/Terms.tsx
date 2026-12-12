import { Link } from 'react-router-dom'
import { LegalPage, Section } from '../components/LegalPage'
import { CONTACT_EMAIL, CONTROLLER } from '../lib/legal'

export function Terms() {
  return (
    <LegalPage
      title="Termos de uso"
      intro="Ao criar uma conta ou usar o Retratto, você concorda com as regras abaixo. Elas são curtas e escritas para serem lidas."
    >
      <Section title="O serviço">
        <p>
          O Retratto, mantido por {CONTROLLER}, gera retratos com inteligência artificial a partir de selfies enviadas por você. Cada estilo
          escolhido gera uma foto e usa 1 crédito. Toda conta nova recebe 1 foto grátis depois de confirmar o e-mail, limitada a uma por pessoa, aparelho e rede.
        </p>
      </Section>

      <Section title="Compra de créditos">
        <ul>
          <li>Créditos são vendidos em pacotes, com preço mostrado na página de compra antes do pagamento. O pagamento é feito por Pix, processado pelo Mercado Pago.</li>
          <li>Os créditos entram na conta assim que o Pix é confirmado e não vencem enquanto a conta existir.</li>
          <li>Você pode desistir da compra em até 7 dias (art. 49 do Código de Defesa do Consumidor). Devolvemos o valor dos créditos ainda não usados: escreva para o nosso e-mail de contato.</li>
        </ul>
      </Section>

      <Section title="Quem pode usar">
        <p>Você precisa ter 18 anos ou mais e informar dados verdadeiros. A conta é pessoal: você é responsável pelo que for feito com ela.</p>
      </Section>

      <Section title="Fotos que você pode enviar">
        <p>Envie apenas fotos suas. É proibido usar o Retratto para:</p>
        <ul>
          <li>gerar imagens de outra pessoa sem a autorização dela;</li>
          <li>enviar fotos de crianças ou adolescentes;</li>
          <li>criar conteúdo sexual, violento, ofensivo, discriminatório ou ilegal;</li>
          <li>se passar por outra pessoa, enganar terceiros ou produzir documentos falsos.</li>
        </ul>
        <p>Se identificarmos uso proibido, podemos bloquear a conta sem devolver créditos.</p>
      </Section>

      <Section title="O que esperar das fotos">
        <ul>
          <li>As fotos são criadas por IA. A semelhança com você depende das selfies enviadas e pode variar entre estilos e tentativas.</li>
          <li>Se a geração de um estilo falhar, o crédito volta para você automaticamente.</li>
          <li>
            A foto 3x4 serve para currículo, crachá e cadastros. Ela <b>não</b> serve para RG, CNH, passaporte ou outros documentos
            oficiais, que exigem foto tirada pelo próprio órgão.
          </li>
          <li>As fotos ficam em Minhas fotos por 72 horas. Baixe as que quiser guardar antes disso.</li>
        </ul>
      </Section>

      <Section title="Direitos sobre as fotos">
        <p>
          As fotos geradas são suas para usar como quiser, inclusive comercialmente, desde que respeitem estes termos e a lei. Não usamos suas
          fotos para divulgar o Retratto.
        </p>
      </Section>

      <Section title="Disponibilidade">
        <p>
          Fazemos o possível para manter o Retratto funcionando, mas ele pode ficar lento ou fora do ar para manutenção, por falhas de
          fornecedores ou por limite diário de uso. O primeiro acesso depois de um período parado pode levar até um minuto.
        </p>
      </Section>

      <Section title="Privacidade">
        <p>
          O uso dos seus dados está explicado na <Link to="/privacidade">política de privacidade</Link>.
        </p>
      </Section>

      <Section title="Encerrar a conta">
        <p>Você pode excluir a conta a qualquer momento, no menu da sua conta. A conta e todas as fotos são apagadas na hora, e créditos restantes são perdidos (salvo o direito de desistência de 7 dias descrito acima).</p>
      </Section>

      <Section title="Mudanças e contato">
        <p>
          Estes termos podem mudar. A data no topo indica a versão atual, e mudanças importantes serão avisadas no site. Dúvidas:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Estes termos seguem a lei brasileira, incluindo o Código de Defesa do
          Consumidor.
        </p>
      </Section>
    </LegalPage>
  )
}
