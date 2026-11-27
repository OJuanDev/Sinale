# Modelo e referências do alfabeto

Os pesos e as poses representativas derivam de [LibraSign](https://www.kaggle.com/datasets/heitorccf/librasign), dataset público de Heitor Câmara Costa Fernandes, distribuído sob GPL 3. O texto da licença acompanha estes artefatos em COPYING. O dataset original permanece disponível na página de origem.

A partir do ZIP de origem, execute os comandos na raiz do Sinale:

```bash
node --import tsx ml-pipeline/train-alphabet.ts /caminho/do/dataset/landmarks
python3 ml-pipeline/alphabet-reference.py /caminho/do/dataset/landmarks public/models/alfabeto/poses.json
```

O treino separa as linhas finais de cada classe para validação, sem identificação de participantes no CSV. A validação mede o desempenho nesse recorte e pode conter gravações das mesmas pessoas. Os pesos classificam quadros de A a Z. Para Ç, o estúdio verifica a forma de C e o deslocamento lateral ao longo de vários quadros. Os arquivos `shared/motion.ts` e `components/Practice.tsx` contêm as regras de movimento e os limiares de aceitação.
