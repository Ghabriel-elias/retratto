@if ($blocked)
Um pedido de fotos foi recusado agora porque o limite do dia acabou.
@else
O Retratto já passou de 80% do limite de fotos do dia.
@endif

Fotos geradas hoje: {{ $used }} de {{ $limit }}.

Se as vendas estiverem crescendo, aumente DAILY_GENERATION_LIMIT no Render (Environment) e salve. O limite zera todo dia às 21h (horário de Brasília).
